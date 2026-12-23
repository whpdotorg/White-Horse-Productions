import {sanitizeEmbeddedMediaArray} from '../src/utils/embeddedMedia.ts';
import {
  generateId,
  generateRandomToken,
  sanitizeTipTapDoc,
  sha256Hex,
  slugify,
} from './security.ts';
import {
  assertD1Write,
  getSettingWithMeta,
  mapMediaRow,
  recordAuditLog,
  upsertSettingOptimistic,
} from './cmsService.ts';
import type {
  CmsD1Database,
  EmbeddedMediaItem,
  MediaRecord,
  PublicServicesPayload,
  ServiceCategoryInput,
  ServiceCategoryRecord,
  ServiceGalleryInputItem,
  ServiceGalleryItem,
  ServiceInput,
  ServiceRecord,
  ServicesCategoryDisplayMode,
  ServicesPageSettings,
  ServicesPageSettingsInput,
  ServiceStatus,
  TipTapDoc,
} from './types.ts';

export const SERVICES_PAGE_SETTINGS_KEY = 'services_page_settings';

const DEFAULT_SERVICES_PAGE_SETTINGS_RAW = {
  eyebrow: 'Our Services',
  heading: 'What We Do',
  description: 'Complete event management and production solutions, from concept to execution.',
  hero_image_id: null as string | null,
  hero_image_alt: '',
  category_display_mode: 'grouped' as ServicesCategoryDisplayMode,
  show_category_covers: false,
  services_section_heading: '',
  services_section_description: '',
  closing_heading: "Planning an event? Let's make it happen.",
  closing_cta_label: 'Discuss Your Event',
  closing_cta_href: '/contact',
};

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

interface RawServiceCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  cover_image_id: string | null;
  cover_image_alt: string;
  enabled: number;
  sort_order: number;
  service_count?: number;
  published_service_count?: number;
  created_at: string;
  updated_at: string;
}

interface RawServiceRow {
  id: string;
  category_id: string | null;
  title: string;
  short_title: string;
  slug: string;
  short_description: string;
  content_json: string;
  main_image_id: string | null;
  main_image_alt: string;
  gallery_json: string;
  embedded_media_json: string;
  deliverables_json: string;
  ideal_for_json: string;
  status: ServiceStatus;
  sort_order: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

interface StoredGalleryEntry {
  mediaId: string;
  alt_text: string;
  caption: string;
}

function sanitizeSafeHref(raw: unknown, fallback = '/contact'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return fallback;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed.slice(0, 300);
  }
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    ) {
      return parsed.toString().slice(0, 300);
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

function parseStringArray(raw: string | undefined | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((v): v is string => typeof v === 'string')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 40);
  } catch {
    return [];
  }
}

function sanitizeStringListInput(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is string => typeof v === 'string')
    .map((s) => s.trim().slice(0, 300))
    .filter(Boolean)
    .slice(0, 40);
}

export function parseServiceGalleryEntries(raw: string | undefined | null): StoredGalleryEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: StoredGalleryEntry[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (typeof item === 'string' && item.trim()) {
        const id = item.trim();
        if (!seen.has(id)) {
          seen.add(id);
          out.push({mediaId: id, alt_text: '', caption: ''});
        }
      } else if (item && typeof item === 'object' && typeof item.mediaId === 'string') {
        const id = item.mediaId.trim();
        if (id && !seen.has(id)) {
          seen.add(id);
          out.push({
            mediaId: id,
            alt_text: sanitizeText(item.alt_text, 300),
            caption: sanitizeText(item.caption, 400),
          });
        }
      }
    }
    return out;
  } catch {
    return [];
  }
}

function parseServiceEmbeddedMedia(raw: string | undefined | null): EmbeddedMediaItem[] {
  if (!raw) return [];
  try {
    return sanitizeEmbeddedMediaArray(JSON.parse(raw));
  } catch {
    return [];
  }
}

function parseTipTapDoc(raw: string | undefined | null): TipTapDoc {
  if (!raw) {
    return {type: 'doc', content: [{type: 'paragraph'}]};
  }
  try {
    return sanitizeTipTapDoc(JSON.parse(raw));
  } catch {
    return {type: 'doc', content: [{type: 'paragraph'}]};
  }
}

async function fetchMediaMap(
  db: CmsD1Database,
  mediaIds: string[],
): Promise<Map<string, MediaRecord>> {
  const uniqueIds = Array.from(new Set(mediaIds.filter(Boolean)));
  const map = new Map<string, MediaRecord>();
  if (uniqueIds.length === 0) return map;

  const chunkSize = 80;
  for (let i = 0; i < uniqueIds.length; i += chunkSize) {
    const chunk = uniqueIds.slice(i, i + chunkSize);
    const placeholders = chunk.map(() => '?').join(',');
    const rows = await db
      .prepare(`SELECT * FROM media WHERE id IN (${placeholders})`)
      .bind(...chunk)
      .all<RawMediaRow>();
    for (const row of rows.results) {
      map.set(row.id, mapMediaRow(row));
    }
  }
  return map;
}

async function mediaExists(db: CmsD1Database, mediaId: string | null): Promise<string | null> {
  if (!mediaId) return null;
  const row = await db
    .prepare('SELECT id FROM media WHERE id = ? LIMIT 1')
    .bind(mediaId)
    .first<{id: string}>();
  return row?.id ?? null;
}

async function ensureUniqueCategorySlug(
  db: CmsD1Database,
  desired: string,
  excludeId?: string,
): Promise<string> {
  const base = slugify(desired) || `category-${generateId('c').slice(-6)}`;
  let candidate = base;
  let counter = 2;
  while (counter < 100) {
    const existing = excludeId
      ? await db
          .prepare('SELECT id FROM service_categories WHERE slug = ? AND id != ? LIMIT 1')
          .bind(candidate, excludeId)
          .first<{id: string}>()
      : await db
          .prepare('SELECT id FROM service_categories WHERE slug = ? LIMIT 1')
          .bind(candidate)
          .first<{id: string}>();
    if (!existing) return candidate;
    candidate = `${base}-${counter}`;
    counter++;
  }
  return `${base}-${Date.now().toString(36)}`;
}

async function ensureUniqueServiceSlug(
  db: CmsD1Database,
  desired: string,
  excludeId?: string,
): Promise<string> {
  const base = slugify(desired) || `service-${generateId('s').slice(-6)}`;
  let candidate = base;
  let counter = 2;
  while (counter < 100) {
    const existing = excludeId
      ? await db
          .prepare('SELECT id FROM services WHERE slug = ? AND id != ? LIMIT 1')
          .bind(candidate, excludeId)
          .first<{id: string}>()
      : await db
          .prepare('SELECT id FROM services WHERE slug = ? LIMIT 1')
          .bind(candidate)
          .first<{id: string}>();
    if (!existing) return candidate;
    candidate = `${base}-${counter}`;
    counter++;
  }
  return `${base}-${Date.now().toString(36)}`;
}

/* ==================== SERVICES PAGE SETTINGS ==================== */

export async function getServicesPageSettings(db: CmsD1Database): Promise<ServicesPageSettings> {
  const row = await getSettingWithMeta(db, SERVICES_PAGE_SETTINGS_KEY);

  let parsed: Record<string, unknown> = {};
  if (row?.value) {
    try {
      parsed = JSON.parse(row.value) as Record<string, unknown>;
    } catch {
      parsed = {};
    }
  }

  const heroImageId =
    typeof parsed.hero_image_id === 'string' && parsed.hero_image_id.trim()
      ? parsed.hero_image_id.trim()
      : null;
  const mediaMap = heroImageId ? await fetchMediaMap(db, [heroImageId]) : new Map<string, MediaRecord>();
  const heroImage = heroImageId ? mediaMap.get(heroImageId) ?? null : null;

  const displayMode: ServicesCategoryDisplayMode =
    parsed.category_display_mode === 'flat' ? 'flat' : 'grouped';

  return {
    eyebrow:
      typeof parsed.eyebrow === 'string'
        ? parsed.eyebrow
        : DEFAULT_SERVICES_PAGE_SETTINGS_RAW.eyebrow,
    heading:
      typeof parsed.heading === 'string' && parsed.heading.trim()
        ? parsed.heading
        : DEFAULT_SERVICES_PAGE_SETTINGS_RAW.heading,
    description:
      typeof parsed.description === 'string'
        ? parsed.description
        : DEFAULT_SERVICES_PAGE_SETTINGS_RAW.description,
    hero_image_id: heroImage ? heroImage.id : null,
    hero_image: heroImage,
    hero_image_alt:
      typeof parsed.hero_image_alt === 'string'
        ? parsed.hero_image_alt
        : DEFAULT_SERVICES_PAGE_SETTINGS_RAW.hero_image_alt,
    category_display_mode: displayMode,
    show_category_covers: Boolean(parsed.show_category_covers),
    services_section_heading:
      typeof parsed.services_section_heading === 'string'
        ? parsed.services_section_heading
        : DEFAULT_SERVICES_PAGE_SETTINGS_RAW.services_section_heading,
    services_section_description:
      typeof parsed.services_section_description === 'string'
        ? parsed.services_section_description
        : DEFAULT_SERVICES_PAGE_SETTINGS_RAW.services_section_description,
    closing_heading:
      typeof parsed.closing_heading === 'string'
        ? parsed.closing_heading
        : DEFAULT_SERVICES_PAGE_SETTINGS_RAW.closing_heading,
    closing_cta_label:
      typeof parsed.closing_cta_label === 'string'
        ? parsed.closing_cta_label
        : DEFAULT_SERVICES_PAGE_SETTINGS_RAW.closing_cta_label,
    closing_cta_href: sanitizeSafeHref(
      parsed.closing_cta_href,
      DEFAULT_SERVICES_PAGE_SETTINGS_RAW.closing_cta_href,
    ),
    updated_at: row?.updated_at ?? null,
  };
}

export async function updateServicesPageSettings(
  db: CmsD1Database,
  patch: ServicesPageSettingsInput,
  administrator: string,
): Promise<{ok: true; settings: ServicesPageSettings} | {ok: false; status: number; error: string}> {
  const current = await getServicesPageSettings(db);
  const nextHeroId =
    'hero_image_id' in patch
      ? patch.hero_image_id
        ? await mediaExists(db, patch.hero_image_id.trim())
        : null
      : current.hero_image_id;

  const stored = {
    eyebrow:
      typeof patch.eyebrow === 'string' ? sanitizeText(patch.eyebrow, 100) : current.eyebrow,
    heading:
      typeof patch.heading === 'string'
        ? sanitizeText(patch.heading, 140) || DEFAULT_SERVICES_PAGE_SETTINGS_RAW.heading
        : current.heading,
    description:
      typeof patch.description === 'string'
        ? sanitizeText(patch.description, 600)
        : current.description,
    hero_image_id: nextHeroId,
    hero_image_alt:
      typeof patch.hero_image_alt === 'string'
        ? sanitizeText(patch.hero_image_alt, 300)
        : current.hero_image_alt,
    category_display_mode:
      patch.category_display_mode === 'flat' || patch.category_display_mode === 'grouped'
        ? patch.category_display_mode
        : current.category_display_mode,
    show_category_covers:
      typeof patch.show_category_covers === 'boolean'
        ? patch.show_category_covers
        : current.show_category_covers,
    services_section_heading:
      typeof patch.services_section_heading === 'string'
        ? sanitizeText(patch.services_section_heading, 140)
        : current.services_section_heading,
    services_section_description:
      typeof patch.services_section_description === 'string'
        ? sanitizeText(patch.services_section_description, 500)
        : current.services_section_description,
    closing_heading:
      typeof patch.closing_heading === 'string'
        ? sanitizeText(patch.closing_heading, 200)
        : current.closing_heading,
    closing_cta_label:
      typeof patch.closing_cta_label === 'string'
        ? sanitizeText(patch.closing_cta_label, 80)
        : current.closing_cta_label,
    closing_cta_href:
      typeof patch.closing_cta_href === 'string'
        ? sanitizeSafeHref(patch.closing_cta_href, '/contact')
        : current.closing_cta_href,
  };

  const saveRes = await upsertSettingOptimistic(
    db,
    SERVICES_PAGE_SETTINGS_KEY,
    JSON.stringify(stored),
    patch.expected_updated_at,
  );
  if (!saveRes.ok) {
    return saveRes;
  }

  await recordAuditLog(
    db,
    administrator,
    'services_settings.update',
    'settings',
    SERVICES_PAGE_SETTINGS_KEY,
    stored.heading,
  );

  return {ok: true, settings: await getServicesPageSettings(db)};
}

/* ==================== SERVICE CATEGORIES ==================== */

function hydrateCategory(
  row: RawServiceCategoryRow,
  mediaMap: Map<string, MediaRecord>,
): ServiceCategoryRecord {
  const coverMedia = row.cover_image_id ? mediaMap.get(row.cover_image_id) ?? null : null;
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description || '',
    cover_image_id: coverMedia ? coverMedia.id : null,
    cover_image: coverMedia,
    cover_image_alt: row.cover_image_alt || '',
    enabled: Boolean(row.enabled),
    sort_order: Number(row.sort_order ?? 0),
    service_count: row.service_count !== undefined ? Number(row.service_count) : undefined,
    published_service_count:
      row.published_service_count !== undefined ? Number(row.published_service_count) : undefined,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function listServiceCategories(
  db: CmsD1Database,
  onlyEnabled = false,
): Promise<ServiceCategoryRecord[]> {
  const whereClause = onlyEnabled ? 'WHERE sc.enabled = 1' : '';
  const rows = await db
    .prepare(
      `SELECT sc.*,
              COUNT(s.id) AS service_count,
              SUM(CASE WHEN s.status = 'published' THEN 1 ELSE 0 END) AS published_service_count
       FROM service_categories sc
       LEFT JOIN services s ON s.category_id = sc.id
       ${whereClause}
       GROUP BY sc.id
       ORDER BY sc.sort_order ASC, sc.created_at ASC`,
    )
    .all<RawServiceCategoryRow>();

  const mediaIds = rows.results
    .map((r) => r.cover_image_id)
    .filter((v): v is string => Boolean(v));
  const mediaMap = await fetchMediaMap(db, mediaIds);
  return rows.results.map((row) => hydrateCategory(row, mediaMap));
}

export async function getServiceCategoryById(
  db: CmsD1Database,
  id: string,
): Promise<ServiceCategoryRecord | null> {
  const row = await db
    .prepare(
      `SELECT sc.*,
              COUNT(s.id) AS service_count,
              SUM(CASE WHEN s.status = 'published' THEN 1 ELSE 0 END) AS published_service_count
       FROM service_categories sc
       LEFT JOIN services s ON s.category_id = sc.id
       WHERE sc.id = ?
       GROUP BY sc.id
       LIMIT 1`,
    )
    .bind(id)
    .first<RawServiceCategoryRow>();
  if (!row) return null;
  const mediaMap = row.cover_image_id
    ? await fetchMediaMap(db, [row.cover_image_id])
    : new Map<string, MediaRecord>();
  return hydrateCategory(row, mediaMap);
}

export async function createServiceCategory(
  db: CmsD1Database,
  input: ServiceCategoryInput,
  administrator: string,
): Promise<
  {ok: true; category: ServiceCategoryRecord} | {ok: false; status: number; error: string}
> {
  const name = sanitizeText(input.name, 120);
  if (!name) {
    return {ok: false, status: 400, error: 'Category name is required.'};
  }
  const slug = await ensureUniqueCategorySlug(db, input.slug?.trim() || name);
  const coverImageId = input.cover_image_id
    ? await mediaExists(db, input.cover_image_id.trim())
    : null;
  const maxOrderRow = await db
    .prepare('SELECT COALESCE(MAX(sort_order), -1) AS max_order FROM service_categories')
    .first<{max_order: number}>();
  const sortOrder =
    typeof input.sort_order === 'number' && Number.isFinite(input.sort_order)
      ? Math.max(0, Math.round(input.sort_order))
      : Number(maxOrderRow?.max_order ?? -1) + 1;

  const id = generateId('srvcat');
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO service_categories
       (id, name, slug, description, cover_image_id, cover_image_alt, enabled, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      name,
      slug,
      sanitizeText(input.description, 500),
      coverImageId,
      sanitizeText(input.cover_image_alt, 300),
      input.enabled === false ? 0 : 1,
      sortOrder,
      now,
      now,
    )
    .run();

  await recordAuditLog(db, administrator, 'service_category.create', 'service_category', id, name);
  const category = await getServiceCategoryById(db, id);
  return {ok: true, category: category!};
}

export async function updateServiceCategory(
  db: CmsD1Database,
  id: string,
  input: ServiceCategoryInput,
  administrator: string,
): Promise<
  {ok: true; category: ServiceCategoryRecord} | {ok: false; status: number; error: string}
> {
  const existing = await db
    .prepare('SELECT * FROM service_categories WHERE id = ? LIMIT 1')
    .bind(id)
    .first<RawServiceCategoryRow>();
  if (!existing) {
    return {ok: false, status: 404, error: 'Service category not found.'};
  }

  const name =
    input.name !== undefined ? sanitizeText(input.name, 120) : existing.name;
  if (!name) {
    return {ok: false, status: 400, error: 'Category name cannot be empty.'};
  }
  const slug =
    input.slug !== undefined
      ? await ensureUniqueCategorySlug(db, input.slug.trim() || name, id)
      : existing.slug;
  const description =
    input.description !== undefined
      ? sanitizeText(input.description, 500)
      : existing.description;
  const coverImageId =
    'cover_image_id' in input
      ? input.cover_image_id
        ? await mediaExists(db, input.cover_image_id.trim())
        : null
      : existing.cover_image_id;
  const coverImageAlt =
    input.cover_image_alt !== undefined
      ? sanitizeText(input.cover_image_alt, 300)
      : existing.cover_image_alt;
  const enabled = input.enabled !== undefined ? (input.enabled ? 1 : 0) : existing.enabled;
  const sortOrder =
    typeof input.sort_order === 'number' && Number.isFinite(input.sort_order)
      ? Math.max(0, Math.round(input.sort_order))
      : existing.sort_order;

  const hasExpected =
    typeof input.expected_updated_at === 'string' && input.expected_updated_at.trim().length > 0;
  const updateRes = await db
    .prepare(
      `UPDATE service_categories
       SET name = ?, slug = ?, description = ?, cover_image_id = ?, cover_image_alt = ?,
           enabled = ?, sort_order = ?, updated_at = ?
       WHERE id = ?${hasExpected ? ' AND updated_at = ?' : ''}`,
    )
    .bind(
      name,
      slug,
      description,
      coverImageId,
      coverImageAlt,
      enabled,
      sortOrder,
      new Date().toISOString(),
      id,
      ...(hasExpected ? [input.expected_updated_at!.trim()] : []),
    )
    .run();
  assertD1Write(updateRes, `service_categories.update:${id}`);
  if (hasExpected && Number(updateRes.meta?.changes ?? 0) === 0) {
    return {
      ok: false,
      status: 409,
      error:
        'This service category was modified in another session. Please reload the latest version before saving again.',
    };
  }

  await recordAuditLog(db, administrator, 'service_category.update', 'service_category', id, name);
  const category = await getServiceCategoryById(db, id);
  return {ok: true, category: category!};
}

export async function reorderServiceCategories(
  db: CmsD1Database,
  orderedIds: string[],
  administrator: string,
): Promise<ServiceCategoryRecord[]> {
  const cleanIds = Array.from(new Set(orderedIds.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)));
  if (cleanIds.length > 0) {
    const now = new Date().toISOString();
    const results = await db.batch(
      cleanIds.map((catId, idx) =>
        db
          .prepare('UPDATE service_categories SET sort_order = ?, updated_at = ? WHERE id = ?')
          .bind(idx, now, catId),
      ),
    );
    results.forEach((r, idx) => assertD1Write(r, `service_categories.reorder:${idx}`));
  }
  await recordAuditLog(
    db,
    administrator,
    'service_category.reorder',
    'service_category',
    'order',
    `${cleanIds.length} categories reordered`,
  );
  return listServiceCategories(db, false);
}

export async function deleteServiceCategory(
  db: CmsD1Database,
  id: string,
  reassignTo: string | null,
  administrator: string,
): Promise<{ok: true} | {ok: false; status: number; error: string}> {
  const existing = await db
    .prepare('SELECT id, name FROM service_categories WHERE id = ? LIMIT 1')
    .bind(id)
    .first<{id: string; name: string}>();
  if (!existing) {
    return {ok: false, status: 404, error: 'Service category not found.'};
  }

  if (reassignTo && reassignTo !== id) {
    const target = await db
      .prepare('SELECT id FROM service_categories WHERE id = ? LIMIT 1')
      .bind(reassignTo)
      .first<{id: string}>();
    if (!target) {
      return {ok: false, status: 400, error: 'Target reassignment category not found.'};
    }
    await db
      .prepare('UPDATE services SET category_id = ?, updated_at = ? WHERE category_id = ?')
      .bind(target.id, new Date().toISOString(), id)
      .run();
  } else {
    // Detach services without deleting them or any media
    await db
      .prepare('UPDATE services SET category_id = NULL, updated_at = ? WHERE category_id = ?')
      .bind(new Date().toISOString(), id)
      .run();
  }

  await db.prepare('DELETE FROM service_categories WHERE id = ?').bind(id).run();
  await recordAuditLog(
    db,
    administrator,
    'service_category.delete',
    'service_category',
    id,
    existing.name,
  );
  return {ok: true};
}

/* ==================== SERVICES CRUD & HYDRATION ==================== */

async function hydrateServices(
  db: CmsD1Database,
  rows: RawServiceRow[],
): Promise<ServiceRecord[]> {
  if (rows.length === 0) return [];

  const mediaIds: string[] = [];
  const categoryIds: string[] = [];
  const parsedGalleries = new Map<string, StoredGalleryEntry[]>();

  for (const row of rows) {
    if (row.main_image_id) mediaIds.push(row.main_image_id);
    if (row.category_id) categoryIds.push(row.category_id);
    const entries = parseServiceGalleryEntries(row.gallery_json);
    parsedGalleries.set(row.id, entries);
    for (const entry of entries) {
      mediaIds.push(entry.mediaId);
    }
  }

  const uniqueCatIds = Array.from(new Set(categoryIds));
  const catMap = new Map<string, RawServiceCategoryRow>();
  if (uniqueCatIds.length > 0) {
    const chunkSize = 80;
    for (let i = 0; i < uniqueCatIds.length; i += chunkSize) {
      const chunk = uniqueCatIds.slice(i, i + chunkSize);
      const placeholders = chunk.map(() => '?').join(',');
      const catRows = await db
        .prepare(`SELECT * FROM service_categories WHERE id IN (${placeholders})`)
        .bind(...chunk)
        .all<RawServiceCategoryRow>();
      for (const c of catRows.results) {
        catMap.set(c.id, c);
        if (c.cover_image_id) mediaIds.push(c.cover_image_id);
      }
    }
  }

  const mediaMap = await fetchMediaMap(db, mediaIds);

  return rows.map((row) => {
    const mainImage = row.main_image_id ? mediaMap.get(row.main_image_id) ?? null : null;
    const rawCat = row.category_id ? catMap.get(row.category_id) : undefined;
    const category = rawCat ? hydrateCategory(rawCat, mediaMap) : null;
    const entries = parsedGalleries.get(row.id) || [];
    const gallery: ServiceGalleryItem[] = [];
    for (const entry of entries) {
      const m = mediaMap.get(entry.mediaId);
      if (m) {
        gallery.push({
          mediaId: m.id,
          url: m.url,
          alt_text: entry.alt_text || m.alt_text || row.title,
          caption: entry.caption || m.caption || '',
          width: m.width,
          height: m.height,
        });
      }
    }

    return {
      id: row.id,
      category_id: category ? category.id : null,
      category,
      title: row.title,
      short_title: row.short_title || row.title,
      slug: row.slug,
      short_description: row.short_description || '',
      content_json: parseTipTapDoc(row.content_json),
      main_image_id: mainImage ? mainImage.id : null,
      main_image: mainImage,
      main_image_alt: row.main_image_alt || mainImage?.alt_text || row.title,
      gallery,
      embedded_media: parseServiceEmbeddedMedia(row.embedded_media_json),
      deliverables: parseStringArray(row.deliverables_json),
      ideal_for: parseStringArray(row.ideal_for_json),
      status: row.status === 'published' ? 'published' : 'draft',
      sort_order: Number(row.sort_order ?? 0),
      published_at: row.published_at ?? null,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  });
}

export async function listAdminServices(
  db: CmsD1Database,
  options: {categoryId?: string; status?: string; search?: string} = {},
): Promise<ServiceRecord[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (options.categoryId === 'uncategorized') {
    conditions.push('category_id IS NULL');
  } else if (options.categoryId) {
    conditions.push('category_id = ?');
    params.push(options.categoryId);
  }
  if (options.status === 'draft' || options.status === 'published') {
    conditions.push('status = ?');
    params.push(options.status);
  }
  if (options.search && options.search.trim()) {
    const q = `%${options.search.trim().toLowerCase()}%`;
    conditions.push('(LOWER(title) LIKE ? OR LOWER(slug) LIKE ? OR LOWER(short_description) LIKE ?)');
    params.push(q, q, q);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = await db
    .prepare(`SELECT * FROM services ${where} ORDER BY sort_order ASC, created_at ASC`)
    .bind(...params)
    .all<RawServiceRow>();
  return hydrateServices(db, rows.results);
}

export async function getAdminServiceById(
  db: CmsD1Database,
  id: string,
): Promise<ServiceRecord | null> {
  const row = await db
    .prepare('SELECT * FROM services WHERE id = ? LIMIT 1')
    .bind(id)
    .first<RawServiceRow>();
  if (!row) return null;
  const hydrated = await hydrateServices(db, [row]);
  return hydrated[0] ?? null;
}

export async function getPublicServicesPayload(db: CmsD1Database): Promise<PublicServicesPayload> {
  const [settings, categories, serviceRows] = await Promise.all([
    getServicesPageSettings(db),
    listServiceCategories(db, true),
    db
      .prepare(
        `SELECT s.*
         FROM services s
         LEFT JOIN service_categories sc ON sc.id = s.category_id
         WHERE s.status = 'published'
           AND (s.category_id IS NULL OR sc.enabled = 1)
         ORDER BY COALESCE(sc.sort_order, 999999) ASC, s.sort_order ASC, s.created_at ASC`,
      )
      .all<RawServiceRow>(),
  ]);

  const services = await hydrateServices(db, serviceRows.results);
  return {settings, categories, services};
}

export async function getPublicServiceBySlug(
  db: CmsD1Database,
  slug: string,
  previewToken?: string | null,
): Promise<{service: ServiceRecord; otherServices: ServiceRecord[]; isPreview: boolean} | null> {
  const row = await db
    .prepare('SELECT * FROM services WHERE slug = ? LIMIT 1')
    .bind(slug)
    .first<RawServiceRow>();
  if (!row) return null;

  let isPreview = false;
  if (row.status !== 'published') {
    if (!previewToken) return null;
    const tokenHash = await sha256Hex(previewToken);
    const tokenRow = await db
      .prepare(
        `SELECT service_id, expires_at FROM service_preview_tokens
         WHERE token_hash = ? AND service_id = ? LIMIT 1`,
      )
      .bind(tokenHash, row.id)
      .first<{service_id: string; expires_at: string}>();
    if (!tokenRow || new Date(tokenRow.expires_at).getTime() < Date.now()) {
      return null;
    }
    isPreview = true;
  }

  const hydrated = await hydrateServices(db, [row]);
  const service = hydrated[0];
  if (!service) return null;

  const otherRows = await db
    .prepare(
      `SELECT s.*
       FROM services s
       LEFT JOIN service_categories sc ON sc.id = s.category_id
       WHERE s.status = 'published'
         AND s.id != ?
         AND (s.category_id IS NULL OR sc.enabled = 1)
       ORDER BY COALESCE(sc.sort_order, 999999) ASC, s.sort_order ASC, s.created_at ASC
       LIMIT 4`,
    )
    .bind(row.id)
    .all<RawServiceRow>();
  const otherServices = await hydrateServices(db, otherRows.results);

  return {service, otherServices, isPreview};
}

async function normalizeGalleryItemsInput(
  db: CmsD1Database,
  items: ServiceGalleryInputItem[] | undefined,
): Promise<StoredGalleryEntry[]> {
  if (!Array.isArray(items)) return [];
  const candidateIds = items
    .map((item) => (typeof item?.mediaId === 'string' ? item.mediaId.trim() : ''))
    .filter(Boolean);
  const mediaMap = await fetchMediaMap(db, candidateIds);
  const seen = new Set<string>();
  const out: StoredGalleryEntry[] = [];
  for (const item of items) {
    const id = typeof item?.mediaId === 'string' ? item.mediaId.trim() : '';
    if (!id || seen.has(id) || !mediaMap.has(id)) continue;
    seen.add(id);
    out.push({
      mediaId: id,
      alt_text: sanitizeText(item.alt_text, 300),
      caption: sanitizeText(item.caption, 400),
    });
  }
  return out.slice(0, 30);
}

export async function createService(
  db: CmsD1Database,
  input: ServiceInput,
  administrator: string,
): Promise<{ok: true; service: ServiceRecord} | {ok: false; status: number; error: string}> {
  const title = sanitizeText(input.title, 160);
  if (!title) {
    return {ok: false, status: 400, error: 'Service title is required.'};
  }
  const shortTitle = sanitizeText(input.short_title, 80) || title;
  const slug = await ensureUniqueServiceSlug(db, input.slug?.trim() || title);

  let categoryId: string | null = null;
  if (input.category_id && input.category_id.trim()) {
    const cat = await db
      .prepare('SELECT id FROM service_categories WHERE id = ? LIMIT 1')
      .bind(input.category_id.trim())
      .first<{id: string}>();
    categoryId = cat?.id ?? null;
  }

  const mainImageId = input.main_image_id
    ? await mediaExists(db, input.main_image_id.trim())
    : null;
  const galleryEntries = await normalizeGalleryItemsInput(db, input.gallery_items);
  const embeddedMedia = sanitizeEmbeddedMediaArray(input.embedded_media || []);
  const deliverables = sanitizeStringListInput(input.deliverables || []);
  const idealFor = sanitizeStringListInput(input.ideal_for || []);
  const contentDoc = sanitizeTipTapDoc(input.content_json ?? {type: 'doc', content: [{type: 'paragraph'}]});
  const status: ServiceStatus = input.status === 'published' ? 'published' : 'draft';

  const maxOrderRow = categoryId
    ? await db
        .prepare('SELECT COALESCE(MAX(sort_order), -1) AS max_order FROM services WHERE category_id = ?')
        .bind(categoryId)
        .first<{max_order: number}>()
    : await db
        .prepare('SELECT COALESCE(MAX(sort_order), -1) AS max_order FROM services WHERE category_id IS NULL')
        .first<{max_order: number}>();
  const sortOrder =
    typeof input.sort_order === 'number' && Number.isFinite(input.sort_order)
      ? Math.max(0, Math.round(input.sort_order))
      : Number(maxOrderRow?.max_order ?? -1) + 1;

  const id = generateId('srv');
  const now = new Date().toISOString();
  const publishedAt = status === 'published' ? now : null;

  await db
    .prepare(
      `INSERT INTO services
       (id, category_id, title, short_title, slug, short_description, content_json,
        main_image_id, main_image_alt, gallery_json, embedded_media_json,
        deliverables_json, ideal_for_json, status, sort_order, published_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      categoryId,
      title,
      shortTitle,
      slug,
      sanitizeText(input.short_description, 500),
      JSON.stringify(contentDoc),
      mainImageId,
      sanitizeText(input.main_image_alt, 300),
      JSON.stringify(galleryEntries),
      JSON.stringify(embeddedMedia),
      JSON.stringify(deliverables),
      JSON.stringify(idealFor),
      status,
      sortOrder,
      publishedAt,
      now,
      now,
    )
    .run();

  await recordAuditLog(db, administrator, 'service.create', 'service', id, title);
  const service = await getAdminServiceById(db, id);
  return {ok: true, service: service!};
}

export async function updateService(
  db: CmsD1Database,
  id: string,
  input: ServiceInput,
  administrator: string,
): Promise<{ok: true; service: ServiceRecord} | {ok: false; status: number; error: string}> {
  const existing = await db
    .prepare('SELECT * FROM services WHERE id = ? LIMIT 1')
    .bind(id)
    .first<RawServiceRow>();
  if (!existing) {
    return {ok: false, status: 404, error: 'Service not found.'};
  }

  const title = input.title !== undefined ? sanitizeText(input.title, 160) : existing.title;
  if (!title) {
    return {ok: false, status: 400, error: 'Service title cannot be empty.'};
  }
  const shortTitle =
    input.short_title !== undefined
      ? sanitizeText(input.short_title, 80) || title
      : existing.short_title;
  const slug =
    input.slug !== undefined
      ? await ensureUniqueServiceSlug(db, input.slug.trim() || title, id)
      : existing.slug;

  let categoryId = existing.category_id;
  if ('category_id' in input) {
    if (input.category_id && input.category_id.trim()) {
      const cat = await db
        .prepare('SELECT id FROM service_categories WHERE id = ? LIMIT 1')
        .bind(input.category_id.trim())
        .first<{id: string}>();
      categoryId = cat?.id ?? null;
    } else {
      categoryId = null;
    }
  }

  const mainImageId =
    'main_image_id' in input
      ? input.main_image_id
        ? await mediaExists(db, input.main_image_id.trim())
        : null
      : existing.main_image_id;
  const mainImageAlt =
    input.main_image_alt !== undefined
      ? sanitizeText(input.main_image_alt, 300)
      : existing.main_image_alt;
  const shortDescription =
    input.short_description !== undefined
      ? sanitizeText(input.short_description, 500)
      : existing.short_description;
  const contentJson =
    input.content_json !== undefined
      ? JSON.stringify(sanitizeTipTapDoc(input.content_json))
      : existing.content_json;
  const galleryJson =
    input.gallery_items !== undefined
      ? JSON.stringify(await normalizeGalleryItemsInput(db, input.gallery_items))
      : existing.gallery_json;
  const embeddedJson =
    input.embedded_media !== undefined
      ? JSON.stringify(sanitizeEmbeddedMediaArray(input.embedded_media))
      : existing.embedded_media_json;
  const deliverablesJson =
    input.deliverables !== undefined
      ? JSON.stringify(sanitizeStringListInput(input.deliverables))
      : existing.deliverables_json;
  const idealForJson =
    input.ideal_for !== undefined
      ? JSON.stringify(sanitizeStringListInput(input.ideal_for))
      : existing.ideal_for_json;

  const status: ServiceStatus =
    input.status === 'published' || input.status === 'draft' ? input.status : existing.status;
  const now = new Date().toISOString();
  const publishedAt =
    status === 'published' ? existing.published_at || now : existing.published_at;
  const sortOrder =
    typeof input.sort_order === 'number' && Number.isFinite(input.sort_order)
      ? Math.max(0, Math.round(input.sort_order))
      : existing.sort_order;

  const hasExpected =
    typeof input.expected_updated_at === 'string' && input.expected_updated_at.trim().length > 0;
  const updateRes = await db
    .prepare(
      `UPDATE services
       SET category_id = ?, title = ?, short_title = ?, slug = ?, short_description = ?,
           content_json = ?, main_image_id = ?, main_image_alt = ?, gallery_json = ?,
           embedded_media_json = ?, deliverables_json = ?, ideal_for_json = ?,
           status = ?, sort_order = ?, published_at = ?, updated_at = ?
       WHERE id = ?${hasExpected ? ' AND updated_at = ?' : ''}`,
    )
    .bind(
      categoryId,
      title,
      shortTitle,
      slug,
      shortDescription,
      contentJson,
      mainImageId,
      mainImageAlt,
      galleryJson,
      embeddedJson,
      deliverablesJson,
      idealForJson,
      status,
      sortOrder,
      publishedAt,
      now,
      id,
      ...(hasExpected ? [input.expected_updated_at!.trim()] : []),
    )
    .run();
  assertD1Write(updateRes, `services.update:${id}`);
  if (hasExpected && Number(updateRes.meta?.changes ?? 0) === 0) {
    return {
      ok: false,
      status: 409,
      error:
        'This service was modified in another session. Please reload the latest version before saving again.',
    };
  }

  await recordAuditLog(db, administrator, 'service.update', 'service', id, title);
  const service = await getAdminServiceById(db, id);
  return {ok: true, service: service!};
}

export async function reorderServicesInCategory(
  db: CmsD1Database,
  orderedIds: string[],
  categoryId: string | null,
  administrator: string,
): Promise<ServiceRecord[]> {
  const cleanIds = Array.from(
    new Set(orderedIds.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)),
  );
  if (cleanIds.length > 0) {
    const now = new Date().toISOString();
    const results = await db.batch(
      cleanIds.map((srvId, idx) =>
        categoryId !== undefined
          ? db
              .prepare('UPDATE services SET sort_order = ?, category_id = ?, updated_at = ? WHERE id = ?')
              .bind(idx, categoryId, now, srvId)
          : db
              .prepare('UPDATE services SET sort_order = ?, updated_at = ? WHERE id = ?')
              .bind(idx, now, srvId),
      ),
    );
    results.forEach((r, idx) => assertD1Write(r, `services.reorder:${idx}`));
  }
  await recordAuditLog(
    db,
    administrator,
    'service.reorder',
    'service',
    categoryId || 'uncategorized',
    `${cleanIds.length} services reordered`,
  );
  return listAdminServices(db, categoryId !== undefined ? {categoryId: categoryId || 'uncategorized'} : {});
}

export async function deleteService(
  db: CmsD1Database,
  id: string,
  administrator: string,
): Promise<{ok: true} | {ok: false; status: number; error: string}> {
  const existing = await db
    .prepare('SELECT id, title FROM services WHERE id = ? LIMIT 1')
    .bind(id)
    .first<{id: string; title: string}>();
  if (!existing) {
    return {ok: false, status: 404, error: 'Service not found.'};
  }
  // Never deletes Media Library records or R2 objects
  await db.prepare('DELETE FROM services WHERE id = ?').bind(id).run();
  await recordAuditLog(db, administrator, 'service.delete', 'service', id, existing.title);
  return {ok: true};
}

export async function createServicePreviewToken(
  db: CmsD1Database,
  serviceId: string,
  administrator: string,
): Promise<
  | {ok: true; token: string; slug: string; expiresAt: string}
  | {ok: false; status: number; error: string}
> {
  const row = await db
    .prepare('SELECT id, slug FROM services WHERE id = ? LIMIT 1')
    .bind(serviceId)
    .first<{id: string; slug: string}>();
  if (!row) {
    return {ok: false, status: 404, error: 'Service not found.'};
  }
  const token = generateRandomToken(24);
  const tokenHash = await sha256Hex(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();

  await db
    .prepare(
      `INSERT INTO service_preview_tokens (token_hash, service_id, created_by, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .bind(tokenHash, row.id, administrator, expiresAt, now.toISOString())
    .run();

  return {ok: true, token, slug: row.slug, expiresAt};
}

export async function listPublishedServicesForSitemap(
  db: CmsD1Database,
): Promise<Array<{slug: string; updated_at: string}>> {
  const rows = await db
    .prepare(
      `SELECT s.slug, s.updated_at
       FROM services s
       LEFT JOIN service_categories sc ON sc.id = s.category_id
       WHERE s.status = 'published'
         AND (s.category_id IS NULL OR sc.enabled = 1)
       ORDER BY COALESCE(sc.sort_order, 999999) ASC, s.sort_order ASC`,
    )
    .all<{slug: string; updated_at: string}>();
  return rows.results;
}

export async function stripMediaReferencesFromServices(
  db: CmsD1Database,
  mediaId: string,
): Promise<void> {
  await db
    .prepare('UPDATE service_categories SET cover_image_id = NULL WHERE cover_image_id = ?')
    .bind(mediaId)
    .run();
  await db
    .prepare('UPDATE services SET main_image_id = NULL WHERE main_image_id = ?')
    .bind(mediaId)
    .run();

  const srvRows = await db
    .prepare('SELECT id, gallery_json FROM services WHERE gallery_json LIKE ?')
    .bind(`%${mediaId}%`)
    .all<{id: string; gallery_json: string}>();
  for (const row of srvRows.results) {
    const filtered = parseServiceGalleryEntries(row.gallery_json).filter(
      (entry) => entry.mediaId !== mediaId,
    );
    await db
      .prepare('UPDATE services SET gallery_json = ? WHERE id = ?')
      .bind(JSON.stringify(filtered), row.id)
      .run();
  }

  const settingsRow = await db
    .prepare('SELECT value FROM settings WHERE key = ? LIMIT 1')
    .bind(SERVICES_PAGE_SETTINGS_KEY)
    .first<{value: string}>();
  if (settingsRow?.value) {
    try {
      const parsed = JSON.parse(settingsRow.value) as Record<string, unknown>;
      if (parsed.hero_image_id === mediaId) {
        parsed.hero_image_id = null;
        await db
          .prepare(
            `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
          )
          .bind(SERVICES_PAGE_SETTINGS_KEY, JSON.stringify(parsed), new Date().toISOString())
          .run();
      }
    } catch {
      // ignore malformed JSON
    }
  }
}
