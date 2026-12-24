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
import {
  DEFAULT_FEATURED_VIDEO_SETTINGS,
  DEFAULT_HOMEPAGE_IMAGE_FALLBACKS,
  DEFAULT_HOMEPAGE_INPUT,
  getCollageFallback,
} from '../src/data/homepageDefaults.ts';
import {SERVICES_CATALOG} from '../src/data/services.ts';
import {parseEmbeddedMediaUrl, sanitizeEmbeddedMediaArray} from '../src/utils/embeddedMedia.ts';
import {normalizeEventDateInput} from '../src/utils/eventDate.ts';
import type {
  AuditLogRecord,
  BlogSettings,
  CategoryRecord,
  CmsD1Database,
  CmsD1PreparedStatement,
  CmsD1Result,
  CmsEnv,
  DashboardStats,
  EmbeddedMediaItem,
  FeaturedWorksSlideInput,
  FeaturedWorksSlideItem,
  HomepageAtomicSavePayload,
  HomepageContent,
  HomepageContentInput,
  HomepageFeaturedVideoInput,
  HomepageFeaturedVideoSettings,
  HomepageImageSlot,
  HomepageImageSlotInput,
  HomepageServiceItem,
  HomepageServiceItemInput,
  HomepageStrengthItem,
  ImageObjectPosition,
  MediaRecord,
  MediaReferencePost,
  MediaReferenceService,
  MediaReferencesReport,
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

export const D1_MAX_IN_CLAUSE_PARAMS = 80;

export async function queryInChunks<T>(
  ids: readonly string[],
  runChunk: (chunk: string[]) => Promise<T[]>,
  chunkSize = D1_MAX_IN_CLAUSE_PARAMS,
): Promise<T[]> {
  const uniqueIds = Array.from(
    new Set(
      ids
        .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        .map((id) => id.trim()),
    ),
  );
  if (uniqueIds.length === 0) return [];
  const size = Math.max(1, Math.min(chunkSize, D1_MAX_IN_CLAUSE_PARAMS));
  const out: T[] = [];
  for (let i = 0; i < uniqueIds.length; i += size) {
    const chunk = uniqueIds.slice(i, i + size);
    const rows = await runChunk(chunk);
    out.push(...rows);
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
    const mediaRows = await queryInChunks(Array.from(mediaIdSet), async (chunk) => {
      const placeholders = chunk.map(() => '?').join(',');
      const mediaRes = await db
        .prepare(`SELECT * FROM media WHERE id IN (${placeholders})`)
        .bind(...chunk)
        .all<RawMediaRow>();
      return mediaRes.results;
    });
    for (const row of mediaRows) {
      mediaMap.set(row.id, mapMediaRow(row));
    }
  }

  const categoriesByPost = new Map<string, CategoryRecord[]>();
  const catRows = await queryInChunks(postIds, async (chunk) => {
    const postPlaceholders = chunk.map(() => '?').join(',');
    const catRes = await db
      .prepare(
        `SELECT pc.post_id, c.id, c.name, c.slug, c.description, c.created_at
         FROM post_categories pc
         INNER JOIN categories c ON c.id = pc.category_id
         WHERE pc.post_id IN (${postPlaceholders})
         ORDER BY c.name ASC`,
      )
      .bind(...chunk)
      .all<RawCategoryRow & {post_id: string}>();
    return catRes.results;
  });

  for (const row of catRows) {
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

export function assertD1Write(result: CmsD1Result | null | undefined, context: string): void {
  if (!result || result.success === false) {
    throw new Error(`Database write failed (${context}).`);
  }
}

export async function getSettingWithMeta(
  db: CmsD1Database,
  key: string,
): Promise<{value: string; updated_at: string} | null> {
  const row = await db
    .prepare('SELECT value, updated_at FROM settings WHERE key = ? LIMIT 1')
    .bind(key)
    .first<{value: string; updated_at: string}>();
  return row ?? null;
}

const CONFLICT_ERROR_MESSAGE =
  'This content was modified in another session. Please reload the latest version before saving again.';

function isConcurrencyConstraintError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /NOT NULL constraint failed:\s*settings\.updated_at|UNIQUE constraint failed:\s*settings\.key|PRIMARY KEY constraint failed|SQLITE_CONSTRAINT/i.test(
    msg,
  );
}

function redactSensitiveText(input: string): string {
  return input
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [REDACTED]')
    .replace(/(password|passcode|secret|token|cookie|authorization)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]')
    .slice(0, 600);
}

export interface StructuredAuditDetails {
  summary: string;
  operation: string;
  entity: string;
  sections?: string[];
  previous_media_ids?: string[];
  new_media_ids?: string[];
  result: 'success' | 'failed' | 'conflict' | 'validation_error';
  failure_reason?: string;
  timestamp: string;
}

function buildAuditLogStatement(
  db: CmsD1Database,
  administrator: string,
  action: string,
  entityType: string,
  entityId: string,
  details: string,
  createdAt = new Date().toISOString(),
): CmsD1PreparedStatement {
  const id = generateId('audit');
  const safeAdmin = (administrator || 'unknown').slice(0, 120);
  const safeDetails = details.slice(0, 4000);
  return db
    .prepare(
      `INSERT INTO audit_logs (id, administrator, action, entity_type, entity_id, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, safeAdmin, action, entityType, entityId, safeDetails, createdAt);
}

export async function recordStructuredAuditLog(
  db: CmsD1Database,
  administrator: string,
  action: string,
  entityType: string,
  entityId: string,
  payload: Omit<StructuredAuditDetails, 'timestamp'> & {timestamp?: string},
): Promise<void> {
  const timestamp = payload.timestamp || new Date().toISOString();
  const structured: StructuredAuditDetails = {
    summary: payload.summary.slice(0, 300),
    operation: payload.operation,
    entity: payload.entity,
    ...(payload.sections && payload.sections.length > 0 ? {sections: payload.sections} : {}),
    ...(payload.previous_media_ids !== undefined
      ? {previous_media_ids: payload.previous_media_ids.slice(0, 80)}
      : {}),
    ...(payload.new_media_ids !== undefined
      ? {new_media_ids: payload.new_media_ids.slice(0, 80)}
      : {}),
    result: payload.result,
    ...(payload.failure_reason
      ? {failure_reason: redactSensitiveText(payload.failure_reason)}
      : {}),
    timestamp,
  };
  const res = await buildAuditLogStatement(
    db,
    administrator,
    action,
    entityType,
    entityId,
    JSON.stringify(structured),
    timestamp,
  ).run();
  assertD1Write(res, `audit_logs.insert:${action}`);
}

/**
 * Prepares an atomic SQLite/D1 statement that updates `settings.updated_at` and `value`
 * ONLY when the stored `updated_at` matches `expectedUpdatedAt` (or inserts ONLY when
 * absent for `expectedUpdatedAt === null`).
 *
 * When a concurrent modification or deletion occurred, the expression forces a NOT NULL
 * or PRIMARY KEY constraint error so the ENTIRE `db.batch(...)` transaction rolls back.
 */
export function prepareOptimisticSettingUpsert(
  db: CmsD1Database,
  key: string,
  value: string,
  now: string,
  expectedUpdatedAt: string | null,
): CmsD1PreparedStatement {
  if (expectedUpdatedAt === null) {
    return db
      .prepare('INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)')
      .bind(key, value, now);
  }
  return db
    .prepare(
      `INSERT INTO settings (key, value, updated_at)
       VALUES (?, ?, CASE WHEN (SELECT updated_at FROM settings WHERE key = ?) = ? THEN ? ELSE NULL END)
       ON CONFLICT(key) DO UPDATE SET
         value = excluded.value,
         updated_at = excluded.updated_at`,
    )
    .bind(key, value, key, expectedUpdatedAt, now);
}

export async function validateExpectedUpdatedAt(
  expectedUpdatedAt: string | null | undefined,
  options?: {requireToken?: boolean},
): Promise<
  | {ok: true; token: string | null | undefined}
  | {ok: false; status: 400; error: string}
> {
  if (expectedUpdatedAt === undefined) {
    if (options?.requireToken !== false) {
      return {
        ok: false,
        status: 400,
        error:
          'Missing expected_updated_at concurrency token. Please reload the latest content before saving.',
      };
    }
    return {ok: true, token: undefined};
  }
  if (expectedUpdatedAt === null) {
    return {ok: true, token: null};
  }
  if (typeof expectedUpdatedAt === 'string' && expectedUpdatedAt.trim().length > 0) {
    return {ok: true, token: expectedUpdatedAt.trim()};
  }
  return {
    ok: false,
    status: 400,
    error: 'Invalid expected_updated_at concurrency token. Please reload the latest content.',
  };
}

export async function upsertSettingOptimistic(
  db: CmsD1Database,
  key: string,
  value: string,
  expectedUpdatedAt?: string | null,
  options?: {requireToken?: boolean},
): Promise<{ok: true; updated_at: string} | {ok: false; status: 400 | 409; error: string}> {
  const tokenCheck = await validateExpectedUpdatedAt(expectedUpdatedAt, options);
  if (!tokenCheck.ok) {
    return tokenCheck;
  }

  const now = new Date().toISOString();

  if (tokenCheck.token === null) {
    const insertRes = await db
      .prepare('INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)')
      .bind(key, value, now)
      .run();
    assertD1Write(insertRes, `settings.insert:${key}`);
    if (Number(insertRes.meta?.changes ?? 0) === 0) {
      return {
        ok: false,
        status: 409,
        error: CONFLICT_ERROR_MESSAGE,
      };
    }
    return {ok: true, updated_at: now};
  }

  if (typeof tokenCheck.token === 'string') {
    const updateRes = await db
      .prepare('UPDATE settings SET value = ?, updated_at = ? WHERE key = ? AND updated_at = ?')
      .bind(value, now, key, tokenCheck.token)
      .run();
    assertD1Write(updateRes, `settings.update:${key}`);
    if (Number(updateRes.meta?.changes ?? 0) === 0) {
      return {
        ok: false,
        status: 409,
        error: CONFLICT_ERROR_MESSAGE,
      };
    }
    return {ok: true, updated_at: now};
  }

  const upsertRes = await db
    .prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind(key, value, now)
    .run();
  assertD1Write(upsertRes, `settings.upsert:${key}`);
  return {ok: true, updated_at: now};
}

export interface MissingMediaReference {
  slot: string;
  mediaId: string;
}

async function validateMediaReferencesExist(
  db: CmsD1Database,
  refs: Array<{slot: string; mediaId: string | null | undefined}>,
): Promise<
  | {ok: true; byId: Map<string, MediaRecord>}
  | {ok: false; status: 400; error: string; missing: MissingMediaReference[]}
> {
  const nonNullRefs = refs.filter(
    (r): r is {slot: string; mediaId: string} =>
      typeof r.mediaId === 'string' && r.mediaId.trim().length > 0,
  );
  if (nonNullRefs.length === 0) {
    return {ok: true, byId: new Map<string, MediaRecord>()};
  }

  const byId = await hydrateMediaByIdMap(
    db,
    nonNullRefs.map((r) => r.mediaId.trim()),
  );
  const missing: MissingMediaReference[] = [];
  for (const ref of nonNullRefs) {
    const id = ref.mediaId.trim();
    if (!byId.has(id)) {
      missing.push({slot: ref.slot, mediaId: id});
    }
  }
  if (missing.length > 0) {
    const summary = missing.map((m) => `${m.slot} (${m.mediaId})`).join(', ');
    return {
      ok: false,
      status: 400,
      error: `Save rejected because one or more referenced images no longer exist in the Media Library: ${summary}. Replace or explicitly remove those image slots before saving.`,
      missing,
    };
  }
  return {ok: true, byId};
}

export async function recordAuditLog(
  db: CmsD1Database,
  administrator: string,
  action: string,
  entityType: string,
  entityId: string,
  details = '',
): Promise<void> {
  const res = await buildAuditLogStatement(
    db,
    administrator,
    action,
    entityType,
    entityId,
    details,
  ).run();
  assertD1Write(res, `audit_logs.insert:${action}`);
}

export async function getBlogSettings(db: CmsD1Database): Promise<BlogSettings> {
  const rows = await db
    .prepare(
      `SELECT key, value, updated_at FROM settings WHERE key IN ('blog_title', 'blog_description', 'posts_per_page', 'default_author')`,
    )
    .all<{key: string; value: string; updated_at: string}>();

  const map = new Map(rows.results.map((r) => [r.key, r.value]));
  const latestUpdatedAt =
    rows.results
      .map((r) => r.updated_at)
      .filter((v): v is string => typeof v === 'string' && v.length > 0)
      .sort()
      .pop() ?? null;
  const parsedPerPage = Number(map.get('posts_per_page') ?? 9);
  return {
    blog_title: map.get('blog_title') || 'White Horse Productions Works',
    blog_description: map.has('blog_description')
      ? (map.get('blog_description') ?? '')
      : 'Production stories, stage architecture insights, and event management dispatches from White Horse Productions.',
    posts_per_page: Number.isFinite(parsedPerPage) && parsedPerPage >= 1 && parsedPerPage <= 50 ? parsedPerPage : 9,
    default_author: map.get('default_author') || 'White Horse Productions',
    updated_at: latestUpdatedAt,
  };
}

export async function updateBlogSettings(
  db: CmsD1Database,
  input: Partial<BlogSettings> & {expected_updated_at?: string | null},
): Promise<{ok: true; settings: BlogSettings} | {ok: false; status: number; error: string}> {
  const current = await getBlogSettings(db);

  if (input.expected_updated_at !== undefined) {
    const currentToken = current.updated_at ?? null;
    const expectedToken =
      typeof input.expected_updated_at === 'string' && input.expected_updated_at.trim()
        ? input.expected_updated_at.trim()
        : null;
    if (currentToken !== expectedToken) {
      return {
        ok: false,
        status: 409,
        error:
          'Settings were updated in another session. Please reload the latest settings before saving again.',
      };
    }
  }

  const now = new Date().toISOString();
  const next: BlogSettings = {
    blog_title:
      typeof input.blog_title === 'string' && input.blog_title.trim()
        ? input.blog_title.trim().slice(0, 140)
        : current.blog_title,
    blog_description:
      typeof input.blog_description === 'string'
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

  const batchResults = await db.batch(
    pairs.map(([k, v]) =>
      db
        .prepare(
          `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        )
        .bind(k, v, now),
    ),
  );
  batchResults.forEach((r, idx) => assertD1Write(r, `settings.blog:${pairs[idx][0]}`));

  return {ok: true, settings: await getBlogSettings(db)};
}

export const HOMEPAGE_FEATURED_VIDEO_KEY = 'homepage_featured_video';

const DEFAULT_FEATURED_VIDEO: HomepageFeaturedVideoSettings = {
  ...DEFAULT_FEATURED_VIDEO_SETTINGS,
};

export async function hydrateMediaByIdMap(
  db: CmsD1Database,
  ids: Array<string | null | undefined>,
): Promise<Map<string, MediaRecord>> {
  const byId = new Map<string, MediaRecord>();
  const rows = await queryInChunks(
    ids.filter((id): id is string => typeof id === 'string'),
    async (chunk) => {
      const placeholders = chunk.map(() => '?').join(', ');
      const res = await db
        .prepare(`SELECT * FROM media WHERE id IN (${placeholders})`)
        .bind(...chunk)
        .all<RawMediaRow>();
      return res.results;
    },
  );
  for (const row of rows) {
    byId.set(row.id, mapMediaRow(row));
  }
  return byId;
}

export async function getHomepageFeaturedVideo(
  db: CmsD1Database,
): Promise<HomepageFeaturedVideoSettings> {
  const row = await getSettingWithMeta(db, HOMEPAGE_FEATURED_VIDEO_KEY);

  if (!row?.value) {
    return {...DEFAULT_FEATURED_VIDEO, updated_at: null};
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
    const rawThumbId =
      typeof parsed.thumbnail_media_id === 'string' && parsed.thumbnail_media_id.trim()
        ? parsed.thumbnail_media_id.trim().slice(0, 128)
        : null;
    const rawThumbAlt =
      typeof parsed.thumbnail_alt === 'string' ? parsed.thumbnail_alt.trim().slice(0, 240) : '';
    const showPlayButton = parsed.show_play_button !== false;

    const thumbMap = await hydrateMediaByIdMap(db, [rawThumbId]);
    const thumbMedia = rawThumbId ? thumbMap.get(rawThumbId) ?? null : null;

    return {
      enabled: Boolean(parsed.enabled) && Boolean(validYt),
      video_url: validYt ? validYt.url : '',
      youtube_id: validYt ? validYt.external_id : null,
      embed_url: validYt ? validYt.embed_url : null,
      media_type: validYt?.media_type === 'short' ? 'short' : 'video',
      heading,
      description,
      // Preserve stored media ID on read even if unresolved so it is never silently wiped
      thumbnail_media_id: rawThumbId,
      thumbnail_url: thumbMedia ? thumbMedia.url : null,
      thumbnail_alt: rawThumbAlt || thumbMedia?.alt_text || '',
      thumbnail_media: thumbMedia,
      show_play_button: showPlayButton,
      updated_at: row.updated_at || null,
    };
  } catch {
    return {...DEFAULT_FEATURED_VIDEO, updated_at: row.updated_at || null};
  }
}

interface NormalizedFeaturedVideoPersisted {
  enabled: boolean;
  video_url: string;
  youtube_id: string | null;
  embed_url: string | null;
  media_type: 'video' | 'short';
  heading: string;
  description: string;
  thumbnail_media_id: string | null;
  thumbnail_alt: string;
  show_play_button: boolean;
}

async function prepareFeaturedVideoSave(
  db: CmsD1Database,
  input: Omit<HomepageFeaturedVideoInput, 'expected_updated_at'>,
  current: HomepageFeaturedVideoSettings,
): Promise<
  | {ok: true; persisted: NormalizedFeaturedVideoPersisted}
  | {ok: false; status: 400; error: string; missing?: MissingMediaReference[]}
> {
  const rawUrl =
    typeof input.video_url === 'string' ? input.video_url.trim() : current.video_url;
  const enabled = typeof input.enabled === 'boolean' ? input.enabled : current.enabled;
  const heading =
    typeof input.heading === 'string' ? input.heading.trim().slice(0, 120) : current.heading;
  const description =
    typeof input.description === 'string'
      ? input.description.trim().slice(0, 320)
      : current.description;
  const thumbnailMediaId =
    'thumbnail_media_id' in input
      ? input.thumbnail_media_id && typeof input.thumbnail_media_id === 'string'
        ? input.thumbnail_media_id.trim().slice(0, 128) || null
        : null
      : current.thumbnail_media_id;
  const thumbnailAlt =
    typeof input.thumbnail_alt === 'string'
      ? input.thumbnail_alt.trim().slice(0, 240)
      : current.thumbnail_alt;
  const showPlayButton =
    typeof input.show_play_button === 'boolean'
      ? input.show_play_button
      : current.show_play_button;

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

  const refCheck = await validateMediaReferencesExist(db, [
    {slot: 'featured_video.thumbnail_media_id', mediaId: thumbnailMediaId},
  ]);
  if (!refCheck.ok) {
    return refCheck;
  }

  return {
    ok: true,
    persisted: {
      enabled: Boolean(enabled && youtubeId),
      video_url: nextUrl,
      youtube_id: youtubeId,
      embed_url: embedUrl,
      media_type: mediaType,
      heading,
      description,
      thumbnail_media_id: thumbnailMediaId,
      thumbnail_alt: thumbnailAlt,
      show_play_button: showPlayButton,
    },
  };
}

export async function updateHomepageFeaturedVideo(
  db: CmsD1Database,
  input: HomepageFeaturedVideoInput,
  administrator: string,
  explicitExpectedUpdatedAt?: string | null,
): Promise<
  | {ok: true; video: HomepageFeaturedVideoSettings}
  | {ok: false; status: number; error: string; missing?: MissingMediaReference[]}
> {
  const effectiveExpected =
    explicitExpectedUpdatedAt !== undefined
      ? explicitExpectedUpdatedAt
      : 'expected_updated_at' in input
        ? input.expected_updated_at
        : undefined;

  const current = await getHomepageFeaturedVideo(db);
  const previousMediaIds = current.thumbnail_media_id ? [current.thumbnail_media_id] : [];

  const tokenCheck = await validateExpectedUpdatedAt(effectiveExpected, {requireToken: true});
  if (!tokenCheck.ok) {
    await recordStructuredAuditLog(
      db,
      administrator,
      'featured_video.update',
      'settings',
      HOMEPAGE_FEATURED_VIDEO_KEY,
      {
        summary: 'Rejected featured video update (missing or invalid concurrency token)',
        operation: 'update',
        entity: HOMEPAGE_FEATURED_VIDEO_KEY,
        sections: ['featured_video'],
        previous_media_ids: previousMediaIds,
        result: 'validation_error',
        failure_reason: tokenCheck.error,
      },
    );
    return tokenCheck;
  }

  const prep = await prepareFeaturedVideoSave(db, input, current);
  if (!prep.ok) {
    await recordStructuredAuditLog(
      db,
      administrator,
      'featured_video.update',
      'settings',
      HOMEPAGE_FEATURED_VIDEO_KEY,
      {
        summary: 'Rejected featured video update (validation failed)',
        operation: 'update',
        entity: HOMEPAGE_FEATURED_VIDEO_KEY,
        sections: ['featured_video'],
        previous_media_ids: previousMediaIds,
        new_media_ids:
          'thumbnail_media_id' in input && typeof input.thumbnail_media_id === 'string'
            ? [input.thumbnail_media_id]
            : undefined,
        result: 'validation_error',
        failure_reason: prep.error,
      },
    );
    return prep;
  }

  const persisted = prep.persisted;
  const newMediaIds = persisted.thumbnail_media_id ? [persisted.thumbnail_media_id] : [];

  const saveRes = await upsertSettingOptimistic(
    db,
    HOMEPAGE_FEATURED_VIDEO_KEY,
    JSON.stringify(persisted),
    tokenCheck.token,
    {requireToken: true},
  );
  if (!saveRes.ok) {
    await recordStructuredAuditLog(
      db,
      administrator,
      'featured_video.update',
      'settings',
      HOMEPAGE_FEATURED_VIDEO_KEY,
      {
        summary: 'Featured video update conflicted with another session',
        operation: 'update',
        entity: HOMEPAGE_FEATURED_VIDEO_KEY,
        sections: ['featured_video'],
        previous_media_ids: previousMediaIds,
        new_media_ids: newMediaIds,
        result: saveRes.status === 409 ? 'conflict' : 'failed',
        failure_reason: saveRes.error,
      },
    );
    return saveRes;
  }

  await recordStructuredAuditLog(
    db,
    administrator,
    'featured_video.update',
    'settings',
    HOMEPAGE_FEATURED_VIDEO_KEY,
    {
      summary:
        persisted.enabled && persisted.youtube_id
          ? `Enabled YouTube video (${persisted.youtube_id})`
          : persisted.youtube_id
            ? `Disabled YouTube video (${persisted.youtube_id})`
            : 'Cleared homepage featured video',
      operation: 'update',
      entity: HOMEPAGE_FEATURED_VIDEO_KEY,
      sections: ['featured_video'],
      previous_media_ids: previousMediaIds,
      new_media_ids: newMediaIds,
      result: 'success',
    },
  );

  const fresh = await getHomepageFeaturedVideo(db);
  return {ok: true, video: fresh};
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

export async function getHeroFeaturedMediaWithMeta(
  db: CmsD1Database,
): Promise<{media: MediaRecord[]; updated_at: string | null}> {
  const row = await getSettingWithMeta(db, HERO_FEATURED_MEDIA_KEY);
  if (!row?.value) return {media: [], updated_at: null};
  const parsed = parseJsonArrayStrings(row.value);
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const id of parsed) {
    const trimmed = id.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    ids.push(trimmed);
    if (ids.length >= MAX_HERO_FEATURED_MEDIA) break;
  }
  if (ids.length === 0) return {media: [], updated_at: row.updated_at || null};
  const byId = await hydrateMediaByIdMap(db, ids);
  return {
    media: ids.map((id) => byId.get(id)).filter((item): item is MediaRecord => Boolean(item)),
    updated_at: row.updated_at || null,
  };
}

export async function getHeroFeaturedMedia(db: CmsD1Database): Promise<MediaRecord[]> {
  const res = await getHeroFeaturedMediaWithMeta(db);
  return res.media;
}

export async function updateHeroFeaturedMedia(
  db: CmsD1Database,
  mediaIds: string[],
  administrator: string,
  expectedUpdatedAt?: string | null,
): Promise<
  | {ok: true; media: MediaRecord[]; updated_at: string | null}
  | {ok: false; status: number; error: string; missing?: MissingMediaReference[]}
> {
  const previousIds = await getHeroFeaturedMediaIds(db);

  const tokenCheck = await validateExpectedUpdatedAt(expectedUpdatedAt, {requireToken: true});
  if (!tokenCheck.ok) {
    await recordStructuredAuditLog(
      db,
      administrator,
      'hero_media.update',
      'settings',
      HERO_FEATURED_MEDIA_KEY,
      {
        summary: 'Rejected hero carousel update (missing or invalid concurrency token)',
        operation: 'update',
        entity: HERO_FEATURED_MEDIA_KEY,
        sections: ['hero_media'],
        previous_media_ids: previousIds,
        result: 'validation_error',
        failure_reason: tokenCheck.error,
      },
    );
    return tokenCheck;
  }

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

  const refCheck = await validateMediaReferencesExist(
    db,
    requested.map((id, idx) => ({slot: `hero_media[${idx}]`, mediaId: id})),
  );
  if (!refCheck.ok) {
    await recordStructuredAuditLog(
      db,
      administrator,
      'hero_media.update',
      'settings',
      HERO_FEATURED_MEDIA_KEY,
      {
        summary: 'Rejected hero carousel update (missing media references)',
        operation: 'update',
        entity: HERO_FEATURED_MEDIA_KEY,
        sections: ['hero_media'],
        previous_media_ids: previousIds,
        new_media_ids: requested,
        result: 'validation_error',
        failure_reason: refCheck.error,
      },
    );
    return refCheck;
  }

  const saveRes = await upsertSettingOptimistic(
    db,
    HERO_FEATURED_MEDIA_KEY,
    JSON.stringify(requested),
    tokenCheck.token,
    {requireToken: true},
  );
  if (!saveRes.ok) {
    await recordStructuredAuditLog(
      db,
      administrator,
      'hero_media.update',
      'settings',
      HERO_FEATURED_MEDIA_KEY,
      {
        summary: 'Hero carousel update conflicted with another session',
        operation: 'update',
        entity: HERO_FEATURED_MEDIA_KEY,
        sections: ['hero_media'],
        previous_media_ids: previousIds,
        new_media_ids: requested,
        result: saveRes.status === 409 ? 'conflict' : 'failed',
        failure_reason: saveRes.error,
      },
    );
    return saveRes;
  }

  await recordStructuredAuditLog(
    db,
    administrator,
    'hero_media.update',
    'settings',
    HERO_FEATURED_MEDIA_KEY,
    {
      summary: `${requested.length} featured hero image${requested.length === 1 ? '' : 's'}`,
      operation: 'update',
      entity: HERO_FEATURED_MEDIA_KEY,
      sections: ['hero_media'],
      previous_media_ids: previousIds,
      new_media_ids: requested,
      result: 'success',
    },
  );

  const fresh = await getHeroFeaturedMediaWithMeta(db);
  return {ok: true, media: fresh.media, updated_at: fresh.updated_at};
}

export const FEATURED_WORKS_SLIDESHOW_KEY = 'featured_works_slideshow';
const MAX_FEATURED_WORKS_SLIDES = 30;

function parseStoredFeaturedWorksEntries(raw: string | null | undefined): FeaturedWorksSlideInput[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: FeaturedWorksSlideInput[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const mediaId = typeof obj.mediaId === 'string' ? obj.mediaId.trim() : '';
      if (!mediaId || seen.has(mediaId)) continue;
      seen.add(mediaId);
      out.push({
        mediaId,
        title: typeof obj.title === 'string' ? obj.title.trim().slice(0, 120) : '',
        caption: typeof obj.caption === 'string' ? obj.caption.trim().slice(0, 240) : '',
        enabled: obj.enabled !== false,
      });
      if (out.length >= MAX_FEATURED_WORKS_SLIDES) break;
    }
    return out;
  } catch {
    return [];
  }
}

export async function getFeaturedWorksSlidesWithMeta(
  db: CmsD1Database,
  includeDisabled = false,
): Promise<{slides: FeaturedWorksSlideItem[]; updated_at: string | null}> {
  const row = await getSettingWithMeta(db, FEATURED_WORKS_SLIDESHOW_KEY);
  const entries = parseStoredFeaturedWorksEntries(row?.value);
  if (entries.length === 0) return {slides: [], updated_at: row?.updated_at ?? null};

  const filteredEntries = includeDisabled ? entries : entries.filter((e) => e.enabled !== false);
  if (filteredEntries.length === 0) return {slides: [], updated_at: row?.updated_at ?? null};

  const ids = filteredEntries.map((e) => e.mediaId);
  const byId = await hydrateMediaByIdMap(db, ids);

  const slides = filteredEntries
    .map((entry): FeaturedWorksSlideItem | null => {
      const media = byId.get(entry.mediaId);
      if (!media) return null;
      return {
        mediaId: media.id,
        url: media.url,
        alt_text: media.alt_text || entry.title || media.filename || 'Featured work photograph',
        title: entry.title ?? '',
        caption: entry.caption ?? '',
        enabled: entry.enabled !== false,
        width: media.width,
        height: media.height,
      };
    })
    .filter((item): item is FeaturedWorksSlideItem => Boolean(item));
  return {slides, updated_at: row?.updated_at ?? null};
}

export async function getFeaturedWorksSlides(
  db: CmsD1Database,
  includeDisabled = false,
): Promise<FeaturedWorksSlideItem[]> {
  const res = await getFeaturedWorksSlidesWithMeta(db, includeDisabled);
  return res.slides;
}

export async function updateFeaturedWorksSlides(
  db: CmsD1Database,
  rawSlides: FeaturedWorksSlideInput[],
  administrator: string,
  expectedUpdatedAt?: string | null,
): Promise<
  | {ok: true; slides: FeaturedWorksSlideItem[]; updated_at: string | null}
  | {ok: false; status: number; error: string; missing?: MissingMediaReference[]}
> {
  const existingRow = await getSettingWithMeta(db, FEATURED_WORKS_SLIDESHOW_KEY);
  const previousIds = parseStoredFeaturedWorksEntries(existingRow?.value).map((s) => s.mediaId);

  const tokenCheck = await validateExpectedUpdatedAt(expectedUpdatedAt, {requireToken: true});
  if (!tokenCheck.ok) {
    await recordStructuredAuditLog(
      db,
      administrator,
      'featured_works.update',
      'settings',
      FEATURED_WORKS_SLIDESHOW_KEY,
      {
        summary: 'Rejected featured works slideshow update (missing or invalid concurrency token)',
        operation: 'update',
        entity: FEATURED_WORKS_SLIDESHOW_KEY,
        sections: ['featured_works_slideshow'],
        previous_media_ids: previousIds,
        result: 'validation_error',
        failure_reason: tokenCheck.error,
      },
    );
    return tokenCheck;
  }

  const seen = new Set<string>();
  const requested: Array<{mediaId: string; title: string; caption: string; enabled: boolean}> = [];
  for (const slide of rawSlides) {
    if (!slide || typeof slide !== 'object') continue;
    const mediaId = typeof slide.mediaId === 'string' ? slide.mediaId.trim() : '';
    if (!mediaId || seen.has(mediaId)) continue;
    seen.add(mediaId);
    requested.push({
      mediaId,
      title: typeof slide.title === 'string' ? slide.title.trim().slice(0, 120) : '',
      caption: typeof slide.caption === 'string' ? slide.caption.trim().slice(0, 240) : '',
      enabled: slide.enabled !== false,
    });
    if (requested.length >= MAX_FEATURED_WORKS_SLIDES) break;
  }

  const refCheck = await validateMediaReferencesExist(
    db,
    requested.map((r, idx) => ({slot: `featured_works_slideshow[${idx}]`, mediaId: r.mediaId})),
  );
  if (!refCheck.ok) {
    await recordStructuredAuditLog(
      db,
      administrator,
      'featured_works.update',
      'settings',
      FEATURED_WORKS_SLIDESHOW_KEY,
      {
        summary: 'Rejected featured works slideshow update (missing media references)',
        operation: 'update',
        entity: FEATURED_WORKS_SLIDESHOW_KEY,
        sections: ['featured_works_slideshow'],
        previous_media_ids: previousIds,
        new_media_ids: requested.map((r) => r.mediaId),
        result: 'validation_error',
        failure_reason: refCheck.error,
      },
    );
    return refCheck;
  }

  const saveRes = await upsertSettingOptimistic(
    db,
    FEATURED_WORKS_SLIDESHOW_KEY,
    JSON.stringify(requested),
    tokenCheck.token,
    {requireToken: true},
  );
  if (!saveRes.ok) {
    await recordStructuredAuditLog(
      db,
      administrator,
      'featured_works.update',
      'settings',
      FEATURED_WORKS_SLIDESHOW_KEY,
      {
        summary: 'Featured works slideshow update conflicted with another session',
        operation: 'update',
        entity: FEATURED_WORKS_SLIDESHOW_KEY,
        sections: ['featured_works_slideshow'],
        previous_media_ids: previousIds,
        new_media_ids: requested.map((r) => r.mediaId),
        result: saveRes.status === 409 ? 'conflict' : 'failed',
        failure_reason: saveRes.error,
      },
    );
    return saveRes;
  }

  const enabledCount = requested.filter((s) => s.enabled).length;
  await recordStructuredAuditLog(
    db,
    administrator,
    'featured_works.update',
    'settings',
    FEATURED_WORKS_SLIDESHOW_KEY,
    {
      summary: `${enabledCount} visible / ${requested.length} total slideshow slide${requested.length === 1 ? '' : 's'}`,
      operation: 'update',
      entity: FEATURED_WORKS_SLIDESHOW_KEY,
      sections: ['featured_works_slideshow'],
      previous_media_ids: previousIds,
      new_media_ids: requested.map((r) => r.mediaId),
      result: 'success',
    },
  );

  const fresh = await getFeaturedWorksSlidesWithMeta(db, true);
  return {ok: true, slides: fresh.slides, updated_at: fresh.updated_at};
}

export const HOMEPAGE_CONTENT_KEY = 'homepage_content';

const ALLOWED_IMAGE_POSITIONS: ReadonlySet<ImageObjectPosition> = new Set([
  'center',
  'top',
  'bottom',
  'left',
  'right',
  'center 20%',
  'center 28%',
]);

function sanitizeTextField(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed.slice(0, maxLen);
}

function sanitizeCtaHref(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (!trimmed) return '';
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

function sanitizeImagePosition(val: unknown, fallback: ImageObjectPosition): ImageObjectPosition {
  if (typeof val === 'string' && ALLOWED_IMAGE_POSITIONS.has(val as ImageObjectPosition)) {
    return val as ImageObjectPosition;
  }
  return fallback;
}

function sanitizeDefaultKey(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim().slice(0, 64);
  return /^[a-z0-9-]+$/i.test(trimmed) ? trimmed : undefined;
}

function sanitizeImageSlotInput(
  raw: unknown,
  fallback: HomepageImageSlotInput,
): HomepageImageSlotInput {
  if (!raw || typeof raw !== 'object') {
    return {...fallback};
  }
  const obj = raw as Record<string, unknown>;
  const mediaId = 'media_id' in obj ? sanitizeNullableId(obj.media_id) : fallback.media_id;
  const altText = 'alt_text' in obj ? sanitizeTextField(obj.alt_text, fallback.alt_text, 240) : fallback.alt_text;
  const position = sanitizeImagePosition(obj.position, fallback.position);
  const removed = typeof obj.removed === 'boolean' ? obj.removed : Boolean(fallback.removed) && !mediaId;
  const defaultKey =
    'default_key' in obj ? sanitizeDefaultKey(obj.default_key) : fallback.default_key;
  return {
    media_id: mediaId,
    alt_text: altText,
    position,
    removed: mediaId ? false : removed,
    ...(defaultKey ? {default_key: defaultKey} : {}),
  };
}

function sanitizeStrengthItems(
  raw: unknown,
  fallback: HomepageStrengthItem[],
): HomepageStrengthItem[] {
  if (!Array.isArray(raw)) return fallback.map((s) => ({...s}));
  const out: HomepageStrengthItem[] = [];
  for (let i = 0; i < Math.min(raw.length, 6); i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const title = sanitizeTextField(obj.title, '', 120);
    const description = sanitizeTextField(obj.description, '', 360);
    if (!title && !description) continue;
    out.push({
      id: sanitizeTextField(obj.id, `strength-${i + 1}`, 80) || `strength-${i + 1}`,
      number: String(i + 1).padStart(2, '0'),
      title,
      description,
    });
  }
  return out;
}

function sanitizeServiceItemsInput(
  raw: unknown,
  fallback: HomepageServiceItemInput[],
): HomepageServiceItemInput[] {
  if (!Array.isArray(raw)) return fallback.map((item) => ({...item, image: {...item.image}}));
  const catalogBySlug = new Map(SERVICES_CATALOG.map((s) => [s.slug, s]));
  const seen = new Set<string>();
  const out: HomepageServiceItemInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const slug = typeof obj.slug === 'string' ? obj.slug.trim() : '';
    const srv = catalogBySlug.get(slug);
    if (!srv || seen.has(slug)) continue;
    seen.add(slug);
    out.push({
      slug,
      enabled: obj.enabled !== false,
      description_override: sanitizeTextField(obj.description_override, '', 360),
      image: sanitizeImageSlotInput(obj.image, {
        media_id: null,
        alt_text: srv.imageAlt,
        position: 'center',
        removed: false,
      }),
    });
  }
  return out;
}

function sanitizePostIdList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of raw) {
    if (typeof id !== 'string') continue;
    const trimmed = id.trim().slice(0, 128);
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= 12) break;
  }
  return out;
}

function cloneDefaultHomepageInput(): HomepageContentInput {
  return {
    hero: {...DEFAULT_HOMEPAGE_INPUT.hero},
    intro: {
      ...DEFAULT_HOMEPAGE_INPUT.intro,
      primary_image: {...DEFAULT_HOMEPAGE_INPUT.intro.primary_image},
      background_image: {...DEFAULT_HOMEPAGE_INPUT.intro.background_image},
    },
    vision: {
      ...DEFAULT_HOMEPAGE_INPUT.vision,
      collage: DEFAULT_HOMEPAGE_INPUT.vision.collage.map((slot) => ({...slot})),
    },
    why_us: {
      ...DEFAULT_HOMEPAGE_INPUT.why_us,
      strengths: DEFAULT_HOMEPAGE_INPUT.why_us.strengths.map((s) => ({...s})),
      collage: DEFAULT_HOMEPAGE_INPUT.why_us.collage.map((slot) => ({...slot})),
    },
    services: {
      ...DEFAULT_HOMEPAGE_INPUT.services,
      items: DEFAULT_HOMEPAGE_INPUT.services.items.map((item) => ({
        ...item,
        image: {...item.image},
      })),
    },
    featured_works: {
      ...DEFAULT_HOMEPAGE_INPUT.featured_works,
      post_ids: [...DEFAULT_HOMEPAGE_INPUT.featured_works.post_ids],
    },
  };
}

function normalizeHomepageInput(
  parsed: Record<string, unknown>,
  base: HomepageContentInput,
): HomepageContentInput {
  const heroObj =
    parsed.hero && typeof parsed.hero === 'object'
      ? (parsed.hero as Record<string, unknown>)
      : {};
  const introObj =
    parsed.intro && typeof parsed.intro === 'object'
      ? (parsed.intro as Record<string, unknown>)
      : {};
  const visionObj =
    parsed.vision && typeof parsed.vision === 'object'
      ? (parsed.vision as Record<string, unknown>)
      : {};
  const whyUsObj =
    parsed.why_us && typeof parsed.why_us === 'object'
      ? (parsed.why_us as Record<string, unknown>)
      : {};
  const servicesObj =
    parsed.services && typeof parsed.services === 'object'
      ? (parsed.services as Record<string, unknown>)
      : {};
  const fwObj =
    parsed.featured_works && typeof parsed.featured_works === 'object'
      ? (parsed.featured_works as Record<string, unknown>)
      : {};

  const normalizeCollage = (
    raw: unknown,
    fallback: HomepageImageSlotInput[],
    maxItems: number,
  ): HomepageImageSlotInput[] => {
    if (!Array.isArray(raw)) return fallback.map((s) => ({...s}));
    const count = Math.min(Math.max(raw.length, 0), maxItems);
    const out: HomepageImageSlotInput[] = [];
    for (let i = 0; i < count; i += 1) {
      const fb = fallback[i] ?? {
        media_id: null,
        alt_text: '',
        position: 'center' as ImageObjectPosition,
        removed: false,
      };
      const rawObj =
        raw[i] && typeof raw[i] === 'object' ? (raw[i] as Record<string, unknown>) : null;
      const slot = sanitizeImageSlotInput(raw[i], fb);
      if (rawObj && !('default_key' in rawObj) && fb.default_key) {
        slot.default_key = fb.default_key;
      }
      out.push(slot);
    }
    return out;
  };

  return {
    hero: {
      headline_line_1:
        'headline_line_1' in heroObj
          ? sanitizeTextField(heroObj.headline_line_1, base.hero.headline_line_1, 80)
          : base.hero.headline_line_1,
      headline_line_2:
        'headline_line_2' in heroObj
          ? sanitizeTextField(heroObj.headline_line_2, base.hero.headline_line_2, 80)
          : base.hero.headline_line_2,
      description:
        'description' in heroObj
          ? sanitizeTextField(heroObj.description, base.hero.description, 400)
          : base.hero.description,
      primary_cta_label:
        'primary_cta_label' in heroObj
          ? sanitizeTextField(heroObj.primary_cta_label, base.hero.primary_cta_label, 60)
          : base.hero.primary_cta_label,
      primary_cta_href:
        'primary_cta_href' in heroObj
          ? sanitizeCtaHref(heroObj.primary_cta_href, base.hero.primary_cta_href) ||
            base.hero.primary_cta_href
          : base.hero.primary_cta_href,
      secondary_cta_label:
        'secondary_cta_label' in heroObj
          ? sanitizeTextField(heroObj.secondary_cta_label, base.hero.secondary_cta_label, 60)
          : base.hero.secondary_cta_label,
      secondary_cta_href:
        'secondary_cta_href' in heroObj
          ? sanitizeCtaHref(heroObj.secondary_cta_href, base.hero.secondary_cta_href) ||
            base.hero.secondary_cta_href
          : base.hero.secondary_cta_href,
    },
    intro: {
      eyebrow:
        'eyebrow' in introObj
          ? sanitizeTextField(introObj.eyebrow, base.intro.eyebrow, 120)
          : base.intro.eyebrow,
      heading:
        'heading' in introObj
          ? sanitizeTextField(introObj.heading, base.intro.heading, 120)
          : base.intro.heading,
      description:
        'description' in introObj
          ? sanitizeTextField(introObj.description, base.intro.description, 1500)
          : base.intro.description,
      supporting_text:
        'supporting_text' in introObj
          ? sanitizeTextField(introObj.supporting_text, base.intro.supporting_text, 1500)
          : base.intro.supporting_text,
      motto:
        'motto' in introObj
          ? sanitizeTextField(introObj.motto, base.intro.motto, 240)
          : base.intro.motto,
      cta_label:
        'cta_label' in introObj
          ? sanitizeTextField(introObj.cta_label, base.intro.cta_label, 80)
          : base.intro.cta_label,
      cta_href:
        'cta_href' in introObj
          ? sanitizeCtaHref(introObj.cta_href, '')
          : base.intro.cta_href,
      primary_image:
        'primary_image' in introObj
          ? sanitizeImageSlotInput(introObj.primary_image, base.intro.primary_image)
          : {...base.intro.primary_image},
      background_image:
        'background_image' in introObj
          ? sanitizeImageSlotInput(introObj.background_image, base.intro.background_image)
          : {...base.intro.background_image},
    },
    vision: {
      heading:
        'heading' in visionObj
          ? sanitizeTextField(visionObj.heading, base.vision.heading, 120)
          : base.vision.heading,
      description:
        'description' in visionObj
          ? sanitizeTextField(visionObj.description, base.vision.description, 1500)
          : base.vision.description,
      supporting_text:
        'supporting_text' in visionObj
          ? sanitizeTextField(visionObj.supporting_text, base.vision.supporting_text, 1500)
          : base.vision.supporting_text,
      collage:
        'collage' in visionObj
          ? normalizeCollage(visionObj.collage, base.vision.collage, 6)
          : base.vision.collage.map((s) => ({...s})),
    },
    why_us: {
      heading:
        'heading' in whyUsObj
          ? sanitizeTextField(whyUsObj.heading, base.why_us.heading, 120)
          : base.why_us.heading,
      description:
        'description' in whyUsObj
          ? sanitizeTextField(whyUsObj.description, base.why_us.description, 1500)
          : base.why_us.description,
      strengths:
        'strengths' in whyUsObj
          ? sanitizeStrengthItems(whyUsObj.strengths, base.why_us.strengths)
          : base.why_us.strengths.map((s) => ({...s})),
      collage:
        'collage' in whyUsObj
          ? normalizeCollage(whyUsObj.collage, base.why_us.collage, 6)
          : base.why_us.collage.map((s) => ({...s})),
    },
    services: {
      enabled:
        typeof servicesObj.enabled === 'boolean' ? servicesObj.enabled : base.services.enabled,
      eyebrow:
        'eyebrow' in servicesObj
          ? sanitizeTextField(servicesObj.eyebrow, base.services.eyebrow, 120)
          : base.services.eyebrow,
      heading:
        'heading' in servicesObj
          ? sanitizeTextField(servicesObj.heading, base.services.heading, 120)
          : base.services.heading,
      description:
        'description' in servicesObj
          ? sanitizeTextField(servicesObj.description, base.services.description, 600)
          : base.services.description,
      items:
        'items' in servicesObj
          ? sanitizeServiceItemsInput(servicesObj.items, base.services.items)
          : base.services.items.map((item) => ({...item, image: {...item.image}})),
    },
    featured_works: {
      enabled:
        typeof fwObj.enabled === 'boolean' ? fwObj.enabled : base.featured_works.enabled,
      eyebrow:
        'eyebrow' in fwObj
          ? sanitizeTextField(fwObj.eyebrow, base.featured_works.eyebrow, 120)
          : base.featured_works.eyebrow,
      heading:
        'heading' in fwObj
          ? sanitizeTextField(fwObj.heading, base.featured_works.heading, 120)
          : base.featured_works.heading,
      description:
        'description' in fwObj
          ? sanitizeTextField(fwObj.description, base.featured_works.description, 600)
          : base.featured_works.description,
      view_all_label:
        'view_all_label' in fwObj
          ? sanitizeTextField(fwObj.view_all_label, base.featured_works.view_all_label, 80)
          : base.featured_works.view_all_label,
      post_ids:
        'post_ids' in fwObj
          ? sanitizePostIdList(fwObj.post_ids)
          : [...base.featured_works.post_ids],
    },
  };
}

async function readRawHomepageInputWithMeta(
  db: CmsD1Database,
): Promise<{input: HomepageContentInput; updated_at: string | null}> {
  const row = await getSettingWithMeta(db, HOMEPAGE_CONTENT_KEY);
  const defaults = cloneDefaultHomepageInput();
  if (!row?.value) return {input: defaults, updated_at: null};

  try {
    const parsed = JSON.parse(row.value) as Record<string, unknown>;
    return {input: normalizeHomepageInput(parsed, defaults), updated_at: row.updated_at || null};
  } catch {
    return {input: defaults, updated_at: row.updated_at || null};
  }
}

async function readRawHomepageInput(db: CmsD1Database): Promise<HomepageContentInput> {
  const res = await readRawHomepageInputWithMeta(db);
  return res.input;
}

function hydrateImageSlot(
  slot: HomepageImageSlotInput,
  byId: Map<string, MediaRecord>,
  fallback?: {key?: string; url: string; alt_text: string; position: ImageObjectPosition},
): HomepageImageSlot {
  const effectiveDefaultKey = slot.default_key ?? fallback?.key;
  const keyProp = effectiveDefaultKey ? {default_key: effectiveDefaultKey} : {};
  const media = slot.media_id ? byId.get(slot.media_id) ?? null : null;
  if (media) {
    return {
      media_id: media.id,
      alt_text: slot.alt_text || media.alt_text || fallback?.alt_text || '',
      position: slot.position || fallback?.position || 'center',
      removed: false,
      ...keyProp,
      media,
      url: media.url,
      is_default: false,
      missing_media: false,
    };
  }
  if (slot.removed) {
    return {
      media_id: null,
      alt_text: slot.alt_text || '',
      position: slot.position || fallback?.position || 'center',
      removed: true,
      ...keyProp,
      media: null,
      url: null,
      is_default: false,
      missing_media: false,
    };
  }
  // If a stored media_id is missing from the Media Library, preserve the stored media_id
  // and use the fallback URL strictly for presentation — never silently rewrite it to null.
  if (slot.media_id) {
    return {
      media_id: slot.media_id,
      alt_text: slot.alt_text || fallback?.alt_text || '',
      position: slot.position || fallback?.position || 'center',
      removed: false,
      ...keyProp,
      media: null,
      url: fallback?.url ?? null,
      is_default: Boolean(fallback?.url),
      missing_media: true,
    };
  }
  return {
    media_id: null,
    alt_text: slot.alt_text || fallback?.alt_text || '',
    position: slot.position || fallback?.position || 'center',
    removed: false,
    ...keyProp,
    media: null,
    url: fallback?.url ?? null,
    is_default: Boolean(fallback?.url),
    missing_media: false,
  };
}

async function hydrateHomepageContent(
  db: CmsD1Database,
  input: HomepageContentInput,
  updatedAt: string | null,
): Promise<HomepageContent> {
  const mediaIds: Array<string | null> = [
    input.intro.primary_image.media_id,
    input.intro.background_image.media_id,
    ...input.vision.collage.map((s) => s.media_id),
    ...input.why_us.collage.map((s) => s.media_id),
    ...input.services.items.map((item) => item.image.media_id),
  ];

  const [byId, heroMediaResult, featuredVideo] = await Promise.all([
    hydrateMediaByIdMap(db, mediaIds),
    getHeroFeaturedMediaWithMeta(db),
    getHomepageFeaturedVideo(db),
  ]);

  const catalogBySlug = new Map(SERVICES_CATALOG.map((s) => [s.slug, s]));
  const hydratedServices: HomepageServiceItem[] = input.services.items
    .map((item) => {
      const srv = catalogBySlug.get(item.slug);
      if (!srv) return null;
      return {
        slug: item.slug,
        enabled: item.enabled,
        description_override: item.description_override,
        title: srv.title,
        short_title: srv.shortTitle,
        default_description: srv.summary,
        resolved_description: item.description_override || srv.summary,
        image: hydrateImageSlot(item.image, byId, {
          url: srv.image,
          alt_text: srv.imageAlt,
          position: 'center',
        }),
      };
    })
    .filter((item): item is HomepageServiceItem => Boolean(item));

  let featuredPosts: PostRecord[] = [];
  if (input.featured_works.post_ids.length > 0) {
    const postRows = await queryInChunks(input.featured_works.post_ids, async (chunk) => {
      const placeholders = chunk.map(() => '?').join(', ');
      const res = await db
        .prepare(
          `SELECT * FROM posts WHERE id IN (${placeholders}) AND status = 'published'`,
        )
        .bind(...chunk)
        .all<RawPostRow>();
      return res.results;
    });
    const hydrated = await hydratePosts(db, postRows);
    const postById = new Map(hydrated.map((p) => [p.id, p]));
    featuredPosts = input.featured_works.post_ids
      .map((id) => postById.get(id))
      .filter((p): p is PostRecord => Boolean(p));
  }

  return {
    hero: {...input.hero},
    hero_media: heroMediaResult.media,
    hero_media_updated_at: heroMediaResult.updated_at,
    featured_video: featuredVideo,
    intro: {
      ...input.intro,
      primary_image: hydrateImageSlot(
        input.intro.primary_image,
        byId,
        DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.intro_primary,
      ),
      background_image: hydrateImageSlot(
        input.intro.background_image,
        byId,
        DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.intro_background,
      ),
    },
    vision: {
      ...input.vision,
      collage: input.vision.collage.map((slot, idx) =>
        hydrateImageSlot(slot, byId, getCollageFallback('vision', slot, idx)),
      ),
    },
    why_us: {
      ...input.why_us,
      strengths: input.why_us.strengths.map((s) => ({...s})),
      collage: input.why_us.collage.map((slot, idx) =>
        hydrateImageSlot(slot, byId, getCollageFallback('why_us', slot, idx)),
      ),
    },
    services: {
      ...input.services,
      items: hydratedServices,
    },
    featured_works: {
      ...input.featured_works,
      // Preserve configured post IDs even if a selected post is temporarily draft/unpublished
      post_ids: [...input.featured_works.post_ids],
      posts: featuredPosts,
    },
    updated_at: updatedAt,
  };
}

export async function getHomepageContent(db: CmsD1Database): Promise<HomepageContent> {
  const {input, updated_at} = await readRawHomepageInputWithMeta(db);
  return hydrateHomepageContent(db, input, updated_at);
}

function collectHomepageMediaRefs(
  input: HomepageContentInput,
): Array<{slot: string; mediaId: string | null}> {
  return [
    {slot: 'intro.primary_image', mediaId: input.intro.primary_image.media_id},
    {slot: 'intro.background_image', mediaId: input.intro.background_image.media_id},
    ...input.vision.collage.map((s, idx) => ({
      slot: `vision.collage[${idx}]`,
      mediaId: s.media_id,
    })),
    ...input.why_us.collage.map((s, idx) => ({
      slot: `why_us.collage[${idx}]`,
      mediaId: s.media_id,
    })),
    ...input.services.items.map((item) => ({
      slot: `services.items.${item.slug}.image`,
      mediaId: item.image.media_id,
    })),
  ];
}

function collectHomepageMediaIds(input: HomepageContentInput): string[] {
  return collectHomepageMediaRefs(input)
    .map((r) => r.mediaId)
    .filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
}

function toPersistedSlot(slot: HomepageImageSlotInput): HomepageImageSlotInput {
  return {
    media_id: slot.media_id,
    alt_text: slot.alt_text,
    position: slot.position,
    removed: slot.media_id ? false : Boolean(slot.removed),
    ...(slot.default_key ? {default_key: slot.default_key} : {}),
  };
}

async function prepareHomepageContentSave(
  db: CmsD1Database,
  patch: Record<string, unknown>,
  current: HomepageContentInput,
): Promise<
  | {ok: true; persisted: HomepageContentInput}
  | {ok: false; status: 400; error: string; missing?: MissingMediaReference[]}
> {
  const next = normalizeHomepageInput(patch, current);

  // Strictly validate EVERY submitted media ID — never silently convert unresolved IDs to null/defaults.
  const mediaCheck = await validateMediaReferencesExist(db, collectHomepageMediaRefs(next));
  if (!mediaCheck.ok) {
    return mediaCheck;
  }

  // Validate requested featured post IDs for existence in `posts` WITHOUT dropping drafts/unpublished posts
  let validPostIds: string[] = [];
  if (next.featured_works.post_ids.length > 0) {
    const existingRows = await queryInChunks(next.featured_works.post_ids, async (chunk) => {
      const placeholders = chunk.map(() => '?').join(', ');
      const rows = await db
        .prepare(`SELECT id FROM posts WHERE id IN (${placeholders})`)
        .bind(...chunk)
        .all<{id: string}>();
      return rows.results;
    });
    const existingSet = new Set(existingRows.map((r) => r.id));
    validPostIds = next.featured_works.post_ids.filter((id) => existingSet.has(id));
  }

  // Build persisted JSON directly from validated input — NEVER from hydrated fallback URLs!
  const persisted: HomepageContentInput = {
    hero: {...next.hero},
    intro: {
      eyebrow: next.intro.eyebrow,
      heading: next.intro.heading,
      description: next.intro.description,
      supporting_text: next.intro.supporting_text,
      motto: next.intro.motto,
      cta_label: next.intro.cta_label,
      cta_href: next.intro.cta_href,
      primary_image: toPersistedSlot(next.intro.primary_image),
      background_image: toPersistedSlot(next.intro.background_image),
    },
    vision: {
      heading: next.vision.heading,
      description: next.vision.description,
      supporting_text: next.vision.supporting_text,
      collage: next.vision.collage.map(toPersistedSlot),
    },
    why_us: {
      heading: next.why_us.heading,
      description: next.why_us.description,
      strengths: next.why_us.strengths.map((s) => ({...s})),
      collage: next.why_us.collage.map(toPersistedSlot),
    },
    services: {
      enabled: next.services.enabled,
      eyebrow: next.services.eyebrow,
      heading: next.services.heading,
      description: next.services.description,
      items: next.services.items.map((item) => ({
        slug: item.slug,
        enabled: item.enabled,
        description_override: item.description_override,
        image: toPersistedSlot(item.image),
      })),
    },
    featured_works: {
      enabled: next.featured_works.enabled,
      eyebrow: next.featured_works.eyebrow,
      heading: next.featured_works.heading,
      description: next.featured_works.description,
      view_all_label: next.featured_works.view_all_label,
      post_ids: validPostIds,
    },
  };

  return {ok: true, persisted};
}

export async function updateHomepageContent(
  db: CmsD1Database,
  patch: Record<string, unknown>,
  administrator: string,
  expectedUpdatedAt?: string | null,
): Promise<
  | {ok: true; homepage: HomepageContent}
  | {ok: false; status: number; error: string; missing?: MissingMediaReference[]}
> {
  const effectiveExpected =
    expectedUpdatedAt !== undefined
      ? expectedUpdatedAt
      : 'expected_updated_at' in patch
        ? typeof patch.expected_updated_at === 'string'
          ? patch.expected_updated_at
          : patch.expected_updated_at === null
            ? null
            : ''
        : undefined;

  const {input: current} = await readRawHomepageInputWithMeta(db);
  const previousMediaIds = collectHomepageMediaIds(current);

  const tokenCheck = await validateExpectedUpdatedAt(effectiveExpected, {requireToken: true});
  if (!tokenCheck.ok) {
    await recordStructuredAuditLog(
      db,
      administrator,
      'homepage.update',
      'settings',
      HOMEPAGE_CONTENT_KEY,
      {
        summary: 'Rejected homepage update (missing or invalid concurrency token)',
        operation: 'update',
        entity: HOMEPAGE_CONTENT_KEY,
        sections: ['homepage'],
        previous_media_ids: previousMediaIds,
        result: 'validation_error',
        failure_reason: tokenCheck.error,
      },
    );
    return tokenCheck;
  }

  const prep = await prepareHomepageContentSave(db, patch, current);
  if (!prep.ok) {
    await recordStructuredAuditLog(
      db,
      administrator,
      'homepage.update',
      'settings',
      HOMEPAGE_CONTENT_KEY,
      {
        summary: 'Rejected homepage update (invalid media references)',
        operation: 'update',
        entity: HOMEPAGE_CONTENT_KEY,
        sections: ['homepage'],
        previous_media_ids: previousMediaIds,
        result: 'validation_error',
        failure_reason: prep.error,
      },
    );
    return prep;
  }

  const newMediaIds = collectHomepageMediaIds(prep.persisted);
  const saveRes = await upsertSettingOptimistic(
    db,
    HOMEPAGE_CONTENT_KEY,
    JSON.stringify(prep.persisted),
    tokenCheck.token,
    {requireToken: true},
  );
  if (!saveRes.ok) {
    await recordStructuredAuditLog(
      db,
      administrator,
      'homepage.update',
      'settings',
      HOMEPAGE_CONTENT_KEY,
      {
        summary: 'Homepage update conflicted with another session',
        operation: 'update',
        entity: HOMEPAGE_CONTENT_KEY,
        sections: ['homepage'],
        previous_media_ids: previousMediaIds,
        new_media_ids: newMediaIds,
        result: saveRes.status === 409 ? 'conflict' : 'failed',
        failure_reason: saveRes.error,
      },
    );
    return saveRes;
  }

  await recordStructuredAuditLog(
    db,
    administrator,
    'homepage.update',
    'settings',
    HOMEPAGE_CONTENT_KEY,
    {
      summary: 'Updated homepage content, layout selections, and imagery',
      operation: 'update',
      entity: HOMEPAGE_CONTENT_KEY,
      sections: ['homepage'],
      previous_media_ids: previousMediaIds,
      new_media_ids: newMediaIds,
      result: 'success',
    },
  );

  // Re-read confirmed persisted state from database
  const fresh = await getHomepageContent(db);
  return {ok: true, homepage: fresh};
}

/**
 * Atomically saves any combination of dirty Homepage sections (`homepage_content`,
 * `hero_featured_media_ids`, `homepage_featured_video`) inside a single D1/SQLite
 * transaction with optimistic concurrency checks on EVERY included key.
 */
export async function saveHomepageAtomicBatch(
  db: CmsD1Database,
  payload: HomepageAtomicSavePayload,
  administrator: string,
): Promise<
  | {ok: true; homepage: HomepageContent; savedSections: string[]}
  | {ok: false; status: number; error: string; missing?: MissingMediaReference[]}
> {
  const hasHomepage = Boolean(payload.homepage && typeof payload.homepage === 'object');
  const hasHero = Array.isArray(payload.hero_media_ids);
  const hasVideo = Boolean(payload.featured_video && typeof payload.featured_video === 'object');

  if (!hasHomepage && !hasHero && !hasVideo) {
    return {
      ok: false,
      status: 400,
      error: 'No modified homepage sections were provided to save.',
    };
  }

  const sections: string[] = [];
  if (hasHomepage) sections.push('homepage');
  if (hasHero) sections.push('hero_media');
  if (hasVideo) sections.push('featured_video');

  const now = new Date().toISOString();
  const statements: CmsD1PreparedStatement[] = [];
  const previousMediaIds: string[] = [];
  const newMediaIds: string[] = [];

  if (hasHomepage) {
    const tokenCheck = await validateExpectedUpdatedAt(payload.expected_updated_at, {
      requireToken: true,
    });
    if (!tokenCheck.ok) {
      await recordStructuredAuditLog(db, administrator, 'homepage.batch_update', 'settings', HOMEPAGE_CONTENT_KEY, {
        summary: 'Rejected atomic homepage save (missing homepage concurrency token)',
        operation: 'batch_update',
        entity: 'homepage',
        sections,
        result: 'validation_error',
        failure_reason: tokenCheck.error,
      });
      return tokenCheck;
    }

    const {input: currentHp} = await readRawHomepageInputWithMeta(db);
    previousMediaIds.push(...collectHomepageMediaIds(currentHp));
    const prep = await prepareHomepageContentSave(
      db,
      payload.homepage as Record<string, unknown>,
      currentHp,
    );
    if (!prep.ok) {
      await recordStructuredAuditLog(db, administrator, 'homepage.batch_update', 'settings', HOMEPAGE_CONTENT_KEY, {
        summary: 'Rejected atomic homepage save (invalid media references)',
        operation: 'batch_update',
        entity: 'homepage',
        sections,
        previous_media_ids: previousMediaIds,
        result: 'validation_error',
        failure_reason: prep.error,
      });
      return prep;
    }
    newMediaIds.push(...collectHomepageMediaIds(prep.persisted));
    statements.push(
      prepareOptimisticSettingUpsert(
        db,
        HOMEPAGE_CONTENT_KEY,
        JSON.stringify(prep.persisted),
        now,
        tokenCheck.token ?? null,
      ),
    );
  }

  if (hasHero) {
    const tokenCheck = await validateExpectedUpdatedAt(payload.expected_hero_media_updated_at, {
      requireToken: true,
    });
    if (!tokenCheck.ok) {
      await recordStructuredAuditLog(db, administrator, 'homepage.batch_update', 'settings', HERO_FEATURED_MEDIA_KEY, {
        summary: 'Rejected atomic homepage save (missing hero media concurrency token)',
        operation: 'batch_update',
        entity: 'homepage',
        sections,
        result: 'validation_error',
        failure_reason: tokenCheck.error,
      });
      return tokenCheck;
    }

    const prevHeroIds = await getHeroFeaturedMediaIds(db);
    previousMediaIds.push(...prevHeroIds);

    const seen = new Set<string>();
    const requestedHero: string[] = [];
    for (const rawId of payload.hero_media_ids!) {
      if (typeof rawId !== 'string') continue;
      const trimmed = rawId.trim();
      if (!trimmed || seen.has(trimmed)) continue;
      seen.add(trimmed);
      requestedHero.push(trimmed);
      if (requestedHero.length >= MAX_HERO_FEATURED_MEDIA) break;
    }

    const heroRefCheck = await validateMediaReferencesExist(
      db,
      requestedHero.map((id, idx) => ({slot: `hero_media[${idx}]`, mediaId: id})),
    );
    if (!heroRefCheck.ok) {
      await recordStructuredAuditLog(db, administrator, 'homepage.batch_update', 'settings', HERO_FEATURED_MEDIA_KEY, {
        summary: 'Rejected atomic homepage save (missing hero media references)',
        operation: 'batch_update',
        entity: 'homepage',
        sections,
        previous_media_ids: previousMediaIds,
        new_media_ids: requestedHero,
        result: 'validation_error',
        failure_reason: heroRefCheck.error,
      });
      return heroRefCheck;
    }
    newMediaIds.push(...requestedHero);
    statements.push(
      prepareOptimisticSettingUpsert(
        db,
        HERO_FEATURED_MEDIA_KEY,
        JSON.stringify(requestedHero),
        now,
        tokenCheck.token ?? null,
      ),
    );
  }

  if (hasVideo) {
    const tokenCheck = await validateExpectedUpdatedAt(payload.expected_featured_video_updated_at, {
      requireToken: true,
    });
    if (!tokenCheck.ok) {
      await recordStructuredAuditLog(db, administrator, 'homepage.batch_update', 'settings', HOMEPAGE_FEATURED_VIDEO_KEY, {
        summary: 'Rejected atomic homepage save (missing featured video concurrency token)',
        operation: 'batch_update',
        entity: 'homepage',
        sections,
        result: 'validation_error',
        failure_reason: tokenCheck.error,
      });
      return tokenCheck;
    }

    const currentVideo = await getHomepageFeaturedVideo(db);
    if (currentVideo.thumbnail_media_id) {
      previousMediaIds.push(currentVideo.thumbnail_media_id);
    }
    const videoPrep = await prepareFeaturedVideoSave(db, payload.featured_video!, currentVideo);
    if (!videoPrep.ok) {
      await recordStructuredAuditLog(db, administrator, 'homepage.batch_update', 'settings', HOMEPAGE_FEATURED_VIDEO_KEY, {
        summary: 'Rejected atomic homepage save (featured video validation failed)',
        operation: 'batch_update',
        entity: 'homepage',
        sections,
        previous_media_ids: previousMediaIds,
        result: 'validation_error',
        failure_reason: videoPrep.error,
      });
      return videoPrep;
    }
    if (videoPrep.persisted.thumbnail_media_id) {
      newMediaIds.push(videoPrep.persisted.thumbnail_media_id);
    }
    statements.push(
      prepareOptimisticSettingUpsert(
        db,
        HOMEPAGE_FEATURED_VIDEO_KEY,
        JSON.stringify(videoPrep.persisted),
        now,
        tokenCheck.token ?? null,
      ),
    );
  }

  const uniquePrev = Array.from(new Set(previousMediaIds));
  const uniqueNext = Array.from(new Set(newMediaIds));

  // Append structured audit log inside the SAME atomic transaction so log + state commit together
  const auditDetails: StructuredAuditDetails = {
    summary: `Saved homepage sections: ${sections.join(', ')}`,
    operation: 'batch_update',
    entity: 'homepage',
    sections,
    previous_media_ids: uniquePrev.slice(0, 80),
    new_media_ids: uniqueNext.slice(0, 80),
    result: 'success',
    timestamp: now,
  };
  statements.push(
    buildAuditLogStatement(
      db,
      administrator,
      'homepage.batch_update',
      'settings',
      sections.join(','),
      JSON.stringify(auditDetails),
      now,
    ),
  );

  try {
    const batchResults = await db.batch(statements);
    batchResults.forEach((r, idx) => assertD1Write(r, `homepage.batch_update:${idx}`));
  } catch (err) {
    const isConflict = isConcurrencyConstraintError(err);
    const errorMsg = isConflict
      ? CONFLICT_ERROR_MESSAGE
      : err instanceof Error
        ? err.message
        : 'Atomic homepage save failed.';
    try {
      await recordStructuredAuditLog(
        db,
        administrator,
        'homepage.batch_update',
        'settings',
        sections.join(','),
        {
          summary: isConflict
            ? `Atomic homepage save rolled back due to conflict (${sections.join(', ')})`
            : `Atomic homepage save failed (${sections.join(', ')})`,
          operation: 'batch_update',
          entity: 'homepage',
          sections,
          previous_media_ids: uniquePrev,
          new_media_ids: uniqueNext,
          result: isConflict ? 'conflict' : 'failed',
          failure_reason: errorMsg,
        },
      );
    } catch {
      // Never mask original batch error
    }
    return {
      ok: false,
      status: isConflict ? 409 : 500,
      error: errorMsg,
    };
  }

  const fresh = await getHomepageContent(db);
  return {ok: true, homepage: fresh, savedSections: sections};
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
    const seenRelated = new Set<string>();
    const collected: RawPostRow[] = [];
    const chunks = await queryInChunks(categoryIds, async (chunk) => {
      const ph = chunk.map(() => '?').join(',');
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
        .bind(post.id, ...chunk)
        .all<RawPostRow>();
      return res.results;
    });
    for (const row of chunks) {
      if (seenRelated.has(row.id)) continue;
      seenRelated.add(row.id);
      collected.push(row);
    }
    relatedRows = collected
      .sort((a, b) => {
        const aHas = a.event_start_date ? 0 : 1;
        const bHas = b.event_start_date ? 0 : 1;
        if (aHas !== bHas) return aHas - bHas;
        const aStart = a.event_start_date || '';
        const bStart = b.event_start_date || '';
        if (aStart !== bStart) return bStart.localeCompare(aStart);
        const aEnd = a.event_end_date || aStart;
        const bEnd = b.event_end_date || bStart;
        if (aEnd !== bEnd) return bEnd.localeCompare(aEnd);
        return (b.created_at || '').localeCompare(a.created_at || '');
      })
      .slice(0, 3);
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
  const limit = Math.min(100, Math.max(1, Math.floor(opts.limit ?? 20)));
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
  expected_updated_at?: string | null;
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

export async function validateMediaIds(db: CmsD1Database, ids: string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const unique = Array.from(
    new Set(
      ids
        .filter((id): id is string => typeof id === 'string')
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  );
  if (unique.length === 0) return [];
  const rows = await queryInChunks(unique, async (chunk) => {
    const ph = chunk.map(() => '?').join(',');
    const res = await db
      .prepare(`SELECT id FROM media WHERE id IN (${ph})`)
      .bind(...chunk)
      .all<{id: string}>();
    return res.results;
  });
  const validSet = new Set(rows.map((r) => r.id));
  return unique.filter((id) => validSet.has(id));
}

async function syncPostCategories(
  db: CmsD1Database,
  postId: string,
  categoryIds: string[],
): Promise<void> {
  const unique = Array.from(
    new Set(
      categoryIds
        .filter((c): c is string => typeof c === 'string')
        .map((c) => c.trim())
        .filter(Boolean),
    ),
  );
  let validCategoryIds: string[] = [];
  if (unique.length > 0) {
    const validCats = await queryInChunks(unique, async (chunk) => {
      const ph = chunk.map(() => '?').join(',');
      const res = await db
        .prepare(`SELECT id FROM categories WHERE id IN (${ph})`)
        .bind(...chunk)
        .all<{id: string}>();
      return res.results;
    });
    validCategoryIds = validCats.map((cat) => cat.id);
  }
  const statements = [
    db.prepare('DELETE FROM post_categories WHERE post_id = ?').bind(postId),
    ...validCategoryIds.map((catId) =>
      db
        .prepare('INSERT OR IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)')
        .bind(postId, catId),
    ),
  ];
  const results = await db.batch(statements);
  results.forEach((r, idx) => assertD1Write(r, `post_categories.sync:${idx}`));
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

  const hasExpected =
    typeof input.expected_updated_at === 'string' && input.expected_updated_at.trim().length > 0;
  const updateRes = await db
    .prepare(
      `UPDATE posts SET
        title = ?, slug = ?, excerpt = ?, content_json = ?,
        featured_image_id = ?, gallery_json = ?, embedded_media_json = ?, status = ?, author = ?,
        seo_title = ?, seo_description = ?, canonical_url = ?,
        og_title = ?, og_description = ?, og_image_id = ?,
        allow_indexing = ?, is_featured = ?, event_start_date = ?, event_end_date = ?,
        published_at = ?, updated_at = ?
       WHERE id = ?${hasExpected ? ' AND updated_at = ?' : ''}`,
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
      ...(hasExpected ? [input.expected_updated_at!.trim()] : []),
    )
    .run();
  assertD1Write(updateRes, `posts.update:${id}`);
  if (hasExpected && Number(updateRes.meta?.changes ?? 0) === 0) {
    return {
      ok: false,
      status: 409,
      error:
        'This article was modified in another session. Please reload the latest version before saving again.',
    };
  }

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
): Promise<{
  media: MediaRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
}> {
  const rawPage = Number(opts.page);
  const rawLimit = Number(opts.limit);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(60, Math.floor(rawLimit)) : 30;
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
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const rows = await db
    .prepare(
      `SELECT * FROM media WHERE ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    )
    .bind(...binds, limit, offset)
    .all<RawMediaRow>();

  return {
    media: rows.results.map(mapMediaRow),
    total,
    page,
    limit,
    totalPages,
    hasMore: page < totalPages,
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

export async function getMediaReferences(
  db: CmsD1Database,
  id: string,
): Promise<{ok: true; references: MediaReferencesReport} | {ok: false; status: number; error: string}> {
  const existing = await db
    .prepare('SELECT id, filename FROM media WHERE id = ? LIMIT 1')
    .bind(id)
    .first<{id: string; filename: string}>();
  if (!existing) {
    return {ok: false, status: 404, error: 'Media item not found.'};
  }

  const [hpMeta, aboutRow, heroRow, fvRow, fwRow, postsRows, hasServicesTable, srvSettingsRow] =
    await Promise.all([
      readRawHomepageInputWithMeta(db),
      getSettingWithMeta(db, 'about_content'),
      getSettingWithMeta(db, HERO_FEATURED_MEDIA_KEY),
      getSettingWithMeta(db, HOMEPAGE_FEATURED_VIDEO_KEY),
      getSettingWithMeta(db, FEATURED_WORKS_SLIDESHOW_KEY),
      db
        .prepare(
          `SELECT id, title, featured_image_id, og_image_id, gallery_json
           FROM posts
           WHERE featured_image_id = ? OR og_image_id = ? OR gallery_json LIKE ?`,
        )
        .bind(id, id, `%${id}%`)
        .all<{
          id: string;
          title: string;
          featured_image_id: string | null;
          og_image_id: string | null;
          gallery_json: string;
        }>(),
      db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'services' LIMIT 1")
        .first<{name: string}>(),
      getSettingWithMeta(db, 'services_page_settings'),
    ]);

  const homepageRefs: string[] = [];
  const hp = hpMeta.input;
  if (hp.intro.primary_image.media_id === id) homepageRefs.push('Intro — Primary Image');
  if (hp.intro.background_image.media_id === id) homepageRefs.push('Intro — Background Image');
  hp.vision.collage.forEach((slot, idx) => {
    if (slot.media_id === id) homepageRefs.push(`Vision Collage — Slot ${idx + 1}`);
  });
  hp.why_us.collage.forEach((slot, idx) => {
    if (slot.media_id === id) homepageRefs.push(`Why Us Collage — Slot ${idx + 1}`);
  });
  hp.services.items.forEach((item) => {
    if (item.image.media_id === id) homepageRefs.push(`Homepage Services — ${item.slug}`);
  });

  const aboutRefs: string[] = [];
  if (aboutRow?.value) {
    try {
      const parsed = JSON.parse(aboutRow.value) as Record<string, unknown>;
      const teamObj = parsed.team as {photo?: {media_id?: unknown}} | undefined;
      const founderObj = parsed.founder as {photo?: {media_id?: unknown}} | undefined;
      const seoObj = parsed.seo as {og_image_id?: unknown} | undefined;
      if (teamObj?.photo?.media_id === id) aboutRefs.push('About Us — Team Photo');
      if (founderObj?.photo?.media_id === id) aboutRefs.push('About Us — Founder Photo');
      if (seoObj?.og_image_id === id) aboutRefs.push('About Us — SEO Open Graph Image');
    } catch {
      // Ignore malformed JSON
    }
  }

  const heroIds = heroRow?.value ? parseJsonArrayStrings(heroRow.value) : [];
  const heroPositions: number[] = [];
  heroIds.forEach((hid, idx) => {
    if (hid.trim() === id) heroPositions.push(idx + 1);
  });

  let featuredVideoRef = false;
  if (fvRow?.value) {
    try {
      const parsed = JSON.parse(fvRow.value) as Record<string, unknown>;
      featuredVideoRef = parsed.thumbnail_media_id === id;
    } catch {
      featuredVideoRef = false;
    }
  }

  const fwEntries = parseStoredFeaturedWorksEntries(fwRow?.value);
  const fwSlides: Array<{position: number; title: string}> = [];
  fwEntries.forEach((entry, idx) => {
    if (entry.mediaId === id) {
      fwSlides.push({position: idx + 1, title: entry.title || `Slide ${idx + 1}`});
    }
  });

  const postRefs: MediaReferencePost[] = [];
  for (const row of postsRows.results) {
    const fields: Array<'featured' | 'og' | 'gallery'> = [];
    if (row.featured_image_id === id) fields.push('featured');
    if (row.og_image_id === id) fields.push('og');
    if (parsePostGalleryEntries(row.gallery_json).some((g) => g.mediaId === id)) {
      fields.push('gallery');
    }
    if (fields.length > 0) {
      postRefs.push({id: row.id, title: row.title, fields});
    }
  }

  const serviceRefs: MediaReferenceService[] = [];
  const serviceCatRefs: Array<{id: string; name: string}> = [];
  if (hasServicesTable?.name) {
    const [catRows, srvRows] = await Promise.all([
      db
        .prepare('SELECT id, name FROM service_categories WHERE cover_image_id = ?')
        .bind(id)
        .all<{id: string; name: string}>(),
      db
        .prepare('SELECT id, title, main_image_id, gallery_json FROM services WHERE main_image_id = ? OR gallery_json LIKE ?')
        .bind(id, `%${id}%`)
        .all<{id: string; title: string; main_image_id: string | null; gallery_json: string}>(),
    ]);
    serviceCatRefs.push(...catRows.results);
    for (const row of srvRows.results) {
      const fields: Array<'main' | 'gallery'> = [];
      if (row.main_image_id === id) fields.push('main');
      if (parsePostGalleryEntries(row.gallery_json).some((g) => g.mediaId === id)) {
        fields.push('gallery');
      }
      if (fields.length > 0) {
        serviceRefs.push({id: row.id, title: row.title, fields});
      }
    }
  }

  let servicesPageSettingsRef = false;
  if (srvSettingsRow?.value) {
    try {
      const parsed = JSON.parse(srvSettingsRow.value) as Record<string, unknown>;
      servicesPageSettingsRef = parsed.hero_image_id === id;
    } catch {
      servicesPageSettingsRef = false;
    }
  }

  const totalReferences =
    homepageRefs.length +
    aboutRefs.length +
    heroPositions.length +
    (featuredVideoRef ? 1 : 0) +
    fwSlides.length +
    postRefs.length +
    serviceRefs.length +
    serviceCatRefs.length +
    (servicesPageSettingsRef ? 1 : 0);

  return {
    ok: true,
    references: {
      media_id: existing.id,
      filename: existing.filename,
      homepage: homepageRefs,
      about: aboutRefs,
      hero_media: {referenced: heroPositions.length > 0, positions: heroPositions},
      featured_video: featuredVideoRef,
      featured_works: {referenced: fwSlides.length > 0, slides: fwSlides},
      posts: postRefs,
      services: serviceRefs,
      service_categories: serviceCatRefs,
      services_page_settings: servicesPageSettingsRef,
      total_references: totalReferences,
    },
  };
}

export async function deleteMedia(
  env: CmsEnv,
  id: string,
  administrator: string,
): Promise<
  | {ok: true; removedReferences: MediaReferencesReport}
  | {ok: false; status: number; error: string}
> {
  const existing = await env.DB.prepare('SELECT * FROM media WHERE id = ? LIMIT 1')
    .bind(id)
    .first<RawMediaRow>();
  if (!existing) {
    return {ok: false, status: 404, error: 'Media item not found.'};
  }

  const refsRes = await getMediaReferences(env.DB, id);
  if (!refsRes.ok) return refsRes;
  const refs = refsRes.references;

  const now = new Date().toISOString();
  const statements: CmsD1PreparedStatement[] = [];
  const affectedSections: string[] = [];

  // Posts cleanup
  statements.push(
    env.DB.prepare('UPDATE posts SET featured_image_id = NULL WHERE featured_image_id = ?').bind(id),
    env.DB.prepare('UPDATE posts SET og_image_id = NULL WHERE og_image_id = ?').bind(id),
  );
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
    statements.push(
      env.DB.prepare('UPDATE posts SET gallery_json = ?, featured_image_id = ? WHERE id = ?').bind(
        JSON.stringify(filtered),
        nextFeatured,
        row.id,
      ),
    );
  }
  if (refs.posts.length > 0) affectedSections.push(`posts(${refs.posts.length})`);

  // Featured Works slideshow cleanup (with optimistic concurrency guard)
  const fwRow = await getSettingWithMeta(env.DB, FEATURED_WORKS_SLIDESHOW_KEY);
  if (fwRow?.value) {
    const fwEntries = parseStoredFeaturedWorksEntries(fwRow.value);
    if (fwEntries.some((entry) => entry.mediaId === id)) {
      const nextEntries = fwEntries.filter((entry) => entry.mediaId !== id);
      affectedSections.push('featured_works_slideshow');
      statements.push(
        prepareOptimisticSettingUpsert(
          env.DB,
          FEATURED_WORKS_SLIDESHOW_KEY,
          JSON.stringify(nextEntries),
          now,
          fwRow.updated_at,
        ),
      );
    }
  }

  // Hero Carousel cleanup (with optimistic concurrency guard)
  const heroRow = await getSettingWithMeta(env.DB, HERO_FEATURED_MEDIA_KEY);
  if (heroRow?.value) {
    const heroIds = parseJsonArrayStrings(heroRow.value)
      .map((h) => h.trim())
      .filter(Boolean);
    if (heroIds.includes(id)) {
      const nextHeroIds = heroIds.filter((hid) => hid !== id);
      affectedSections.push('hero_media');
      statements.push(
        prepareOptimisticSettingUpsert(
          env.DB,
          HERO_FEATURED_MEDIA_KEY,
          JSON.stringify(nextHeroIds),
          now,
          heroRow.updated_at,
        ),
      );
    }
  }

  // Featured Video thumbnail cleanup (with optimistic concurrency guard)
  const fvRow = await getSettingWithMeta(env.DB, HOMEPAGE_FEATURED_VIDEO_KEY);
  if (fvRow?.value) {
    try {
      const fvParsed = JSON.parse(fvRow.value) as Record<string, unknown>;
      if (fvParsed.thumbnail_media_id === id) {
        fvParsed.thumbnail_media_id = null;
        affectedSections.push('featured_video');
        statements.push(
          prepareOptimisticSettingUpsert(
            env.DB,
            HOMEPAGE_FEATURED_VIDEO_KEY,
            JSON.stringify(fvParsed),
            now,
            fvRow.updated_at,
          ),
        );
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  // Homepage CMS image slots cleanup (with optimistic concurrency guard & removed: true)
  const hpMeta = await readRawHomepageInputWithMeta(env.DB);
  let hpChanged = false;
  const stripSlot = (slot: HomepageImageSlotInput): HomepageImageSlotInput => {
    if (slot.media_id === id) {
      hpChanged = true;
      return {...slot, media_id: null, removed: true};
    }
    return slot;
  };
  const nextHp: HomepageContentInput = {
    ...hpMeta.input,
    intro: {
      ...hpMeta.input.intro,
      primary_image: stripSlot(hpMeta.input.intro.primary_image),
      background_image: stripSlot(hpMeta.input.intro.background_image),
    },
    vision: {
      ...hpMeta.input.vision,
      collage: hpMeta.input.vision.collage.map(stripSlot),
    },
    why_us: {
      ...hpMeta.input.why_us,
      collage: hpMeta.input.why_us.collage.map(stripSlot),
    },
    services: {
      ...hpMeta.input.services,
      items: hpMeta.input.services.items.map((item) => ({
        ...item,
        image: stripSlot(item.image),
      })),
    },
  };
  if (hpChanged && hpMeta.updated_at !== null) {
    affectedSections.push('homepage');
    statements.push(
      prepareOptimisticSettingUpsert(
        env.DB,
        HOMEPAGE_CONTENT_KEY,
        JSON.stringify(nextHp),
        now,
        hpMeta.updated_at,
      ),
    );
  }

  // Services CMS tables & page settings cleanup (if migrated)
  const hasServicesTable = await env.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'services' LIMIT 1",
  ).first<{name: string}>();
  if (hasServicesTable?.name) {
    statements.push(
      env.DB.prepare(
        'UPDATE service_categories SET cover_image_id = NULL WHERE cover_image_id = ?',
      ).bind(id),
      env.DB.prepare('UPDATE services SET main_image_id = NULL WHERE main_image_id = ?').bind(id),
    );
    const srvRows = await env.DB.prepare(
      'SELECT id, gallery_json FROM services WHERE gallery_json LIKE ?',
    )
      .bind(`%${id}%`)
      .all<{id: string; gallery_json: string}>();
    for (const row of srvRows.results) {
      const filtered = parsePostGalleryEntries(row.gallery_json).filter(
        (entry) => entry.mediaId !== id,
      );
      statements.push(
        env.DB.prepare('UPDATE services SET gallery_json = ? WHERE id = ?').bind(
          JSON.stringify(filtered),
          row.id,
        ),
      );
    }
    if (refs.services.length > 0 || refs.service_categories.length > 0) {
      affectedSections.push('services');
    }
  }
  const srvSettingsRow = await getSettingWithMeta(env.DB, 'services_page_settings');
  if (srvSettingsRow?.value) {
    try {
      const parsed = JSON.parse(srvSettingsRow.value) as Record<string, unknown>;
      if (parsed.hero_image_id === id) {
        parsed.hero_image_id = null;
        affectedSections.push('services_page_settings');
        statements.push(
          prepareOptimisticSettingUpsert(
            env.DB,
            'services_page_settings',
            JSON.stringify(parsed),
            now,
            srvSettingsRow.updated_at,
          ),
        );
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  // About Us CMS media cleanup (with optimistic concurrency guard)
  const aboutSettingsRow = await getSettingWithMeta(env.DB, 'about_content');
  if (aboutSettingsRow?.value) {
    try {
      const parsed = JSON.parse(aboutSettingsRow.value) as Record<string, unknown>;
      let aboutChanged = false;
      const teamObj = parsed.team as {photo?: {media_id?: unknown}} | undefined;
      if (teamObj?.photo?.media_id === id) {
        teamObj.photo.media_id = null;
        aboutChanged = true;
      }
      const founderObj = parsed.founder as {photo?: {media_id?: unknown}} | undefined;
      if (founderObj?.photo?.media_id === id) {
        founderObj.photo.media_id = null;
        aboutChanged = true;
      }
      const seoObj = parsed.seo as {og_image_id?: unknown} | undefined;
      if (seoObj?.og_image_id === id) {
        seoObj.og_image_id = null;
        aboutChanged = true;
      }
      if (aboutChanged) {
        affectedSections.push('about_content');
        statements.push(
          prepareOptimisticSettingUpsert(
            env.DB,
            'about_content',
            JSON.stringify(parsed),
            now,
            aboutSettingsRow.updated_at,
          ),
        );
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  // Delete media row + structured audit log inside the SAME atomic transaction
  statements.push(env.DB.prepare('DELETE FROM media WHERE id = ?').bind(id));
  const auditPayload: StructuredAuditDetails = {
    summary:
      affectedSections.length > 0
        ? `Deleted "${existing.filename}" and detached from: ${affectedSections.join(', ')}`
        : `Deleted "${existing.filename}" (no active references)`,
    operation: 'delete',
    entity: 'media',
    ...(affectedSections.length > 0 ? {sections: affectedSections} : {}),
    previous_media_ids: [id],
    new_media_ids: [],
    result: 'success',
    timestamp: now,
  };
  statements.push(
    buildAuditLogStatement(
      env.DB,
      administrator,
      'media.delete',
      'media',
      id,
      JSON.stringify(auditPayload),
      now,
    ),
  );

  try {
    const batchResults = await env.DB.batch(statements);
    batchResults.forEach((r, idx) => assertD1Write(r, `media.delete:${id}:${idx}`));
  } catch (err) {
    const isConflict = isConcurrencyConstraintError(err);
    const errorMsg = isConflict
      ? 'A section referencing this image was modified in another session. Deletion was rolled back; please retry.'
      : err instanceof Error
        ? err.message
        : 'Media deletion failed and was rolled back.';
    try {
      await recordStructuredAuditLog(env.DB, administrator, 'media.delete', 'media', id, {
        summary: `Failed to delete "${existing.filename}"`,
        operation: 'delete',
        entity: 'media',
        sections: affectedSections,
        previous_media_ids: [id],
        result: isConflict ? 'conflict' : 'failed',
        failure_reason: errorMsg,
      });
    } catch {
      // Never mask original error
    }
    return {ok: false, status: isConflict ? 409 : 500, error: errorMsg};
  }

  // Only delete R2 binary AFTER the database transaction commits cleanly
  if (!existing.storage_key.startsWith('assets/')) {
    try {
      await env.MEDIA_BUCKET.delete(existing.storage_key);
    } catch (err) {
      console.warn('[CMS] R2 delete warning:', err);
    }
  }

  return {ok: true, removedReferences: refs};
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
