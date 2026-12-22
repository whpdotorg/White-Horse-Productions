import {SERVICES_CATALOG} from '../src/data/services.ts';
import type {CmsD1Database, TipTapDoc} from './types.ts';

let localSeedCheckDone = false;

const BROCHURE_MEDIA_SEEDS = [
  {
    id: 'media-brochure-akamai',
    filename: 'akamai_summit.jpg',
    storage_key: 'assets/brochure/akamai_summit.jpg',
    mime_type: 'image/jpeg',
    file_size: 260000,
    width: 1600,
    height: 1066,
    alt_text: 'Akamai Digital India Leadership Summit 90-degree wrap LED stage in Bengaluru',
    caption: 'Akamai Digital India Leadership Summit architectural LED stage execution.',
  },
  {
    id: 'media-brochure-oppo-meet',
    filename: 'oppo_gratitude_meet.jpg',
    storage_key: 'assets/brochure/oppo_gratitude_meet.jpg',
    mime_type: 'image/jpeg',
    file_size: 245000,
    width: 1600,
    height: 1066,
    alt_text: "OPPO Partner's Gratitude Meet awards stage and aerial beam lighting in Karnataka",
    caption: "OPPO Partner's Gratitude Meet 2024 Karnataka awards stage.",
  },
  {
    id: 'media-brochure-oppo-luminous',
    filename: 'oppo_luminous_launch.jpg',
    storage_key: 'assets/brochure/oppo_luminous_launch.jpg',
    mime_type: 'image/jpeg',
    file_size: 230000,
    width: 1600,
    height: 1066,
    alt_text: 'OPPO Luminous product showcase stage lighting and display setup',
    caption: 'OPPO Luminous brand launch stage and ambient lighting setup.',
  },
  {
    id: 'media-brochure-vivo',
    filename: 'vivo_v25_unveil.jpg',
    storage_key: 'assets/brochure/vivo_v25_unveil.jpg',
    mime_type: 'image/jpeg',
    file_size: 240000,
    width: 1600,
    height: 1066,
    alt_text: 'Vivo V25 Pro celebrity unveil and red-carpet media backdrop',
    caption: 'Vivo V25 Pro celebrity product unveil and Champions Night awards.',
  },
  {
    id: 'media-brochure-credai',
    filename: 'credai_conclave.jpg',
    storage_key: 'assets/brochure/credai_conclave.jpg',
    mime_type: 'image/jpeg',
    file_size: 255000,
    width: 1600,
    height: 1066,
    alt_text: 'CREDAI Conclave grand ballroom conference stage and panoramic screen',
    caption: 'CREDAI Conclave & Business Leadership Series convention setup.',
  },
  {
    id: 'media-brochure-tourism',
    filename: 'karnataka_tourism_summit.jpg',
    storage_key: 'assets/brochure/karnataka_tourism_summit.jpg',
    mime_type: 'image/jpeg',
    file_size: 250000,
    width: 1600,
    height: 1066,
    alt_text: 'Incredible India and Karnataka Tourism international conclave and exhibition pavilion',
    caption: 'Incredible India & Karnataka Tourism international conclave and cultural showcase.',
  },
  {
    id: 'media-brochure-confetti',
    filename: 'live_confetti_concert.jpg',
    storage_key: 'assets/brochure/live_confetti_concert.jpg',
    mime_type: 'image/jpeg',
    file_size: 270000,
    width: 1600,
    height: 1066,
    alt_text: 'Outdoor live music festival stage with golden confetti cannons and lighting rig',
    caption: 'Live Music Festival stage production with CO2 cryo jets and confetti finale.',
  },
  {
    id: 'media-brochure-pyro',
    filename: 'festival_pyro_finale.jpg',
    storage_key: 'assets/brochure/festival_pyro_finale.jpg',
    mime_type: 'image/jpeg',
    file_size: 265000,
    width: 1600,
    height: 1066,
    alt_text: 'Festival stage pyrotechnic finale and crowd production',
    caption: 'Pyrotechnic finale and heavy outdoor aluminum trussing rig.',
  },
  {
    id: 'media-brochure-concert-lights',
    filename: 'concert_light_array.jpg',
    storage_key: 'assets/brochure/concert_light_array.jpg',
    mime_type: 'image/jpeg',
    file_size: 248000,
    width: 1600,
    height: 1066,
    alt_text: 'Overhead box-truss intelligent beam and wash lighting array',
    caption: 'Intelligent moving-head beam lighting array in live production.',
  },
];

const INITIAL_SERVICE_CATEGORIES = [
  {
    id: 'srvcat-planning-strategy',
    name: 'Event Planning & Strategy',
    slug: 'event-planning-and-strategy',
    description: 'End-to-end event leadership, brand storytelling, and digital campaign amplification.',
    cover_slug: 'event-management',
    sort_order: 0,
  },
  {
    id: 'srvcat-production-technical',
    name: 'Production & Technical',
    slug: 'production-and-technical',
    description: 'Stage architecture, LED engineering, special effects, and multi-camera film production.',
    cover_slug: 'led-display-and-av-solutions',
    sort_order: 1,
  },
  {
    id: 'srvcat-experiences-hospitality',
    name: 'Experiences & Hospitality',
    slug: 'experiences-and-hospitality',
    description: 'Artist curation, guest hospitality, curated corporate gifting, and ground logistics.',
    cover_slug: 'hospitality-and-catering',
    sort_order: 2,
  },
];

const SERVICE_CATEGORY_MAP: Record<string, string> = {
  'event-management': 'srvcat-planning-strategy',
  'brand-identity-development': 'srvcat-planning-strategy',
  'design-and-branding': 'srvcat-planning-strategy',
  'digital-marketing': 'srvcat-planning-strategy',
  'led-display-and-av-solutions': 'srvcat-production-technical',
  'production-and-technical-execution': 'srvcat-production-technical',
  'pyrotechnics-and-special-effects': 'srvcat-production-technical',
  'video-production-and-content-creation': 'srvcat-production-technical',
  'artist-management': 'srvcat-experiences-hospitality',
  'corporate-gifting': 'srvcat-experiences-hospitality',
  'hospitality-and-catering': 'srvcat-experiences-hospitality',
  'logistics-and-accommodation': 'srvcat-experiences-hospitality',
};

function guessMimeType(pathStr: string): string {
  const lower = pathStr.toLowerCase();
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.avif')) return 'image/avif';
  return 'image/jpeg';
}

async function ensureLocalAssetMediaRow(
  db: CmsD1Database,
  publicUrl: string,
  altText: string,
  now: string,
): Promise<string | null> {
  const storageKey = publicUrl.replace(/^\/+/, '');
  if (!storageKey.startsWith('assets/')) return null;

  const existing = await db
    .prepare('SELECT id FROM media WHERE storage_key = ? LIMIT 1')
    .bind(storageKey)
    .first<{id: string}>();
  if (existing?.id) return existing.id;

  const filename = storageKey.split('/').pop() || 'service-image.jpg';
  const safeIdBase = storageKey
    .replace(/^assets\//, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 48);
  const id = `media-${safeIdBase}`;

  await db
    .prepare(
      `INSERT OR IGNORE INTO media (id, filename, storage_key, mime_type, file_size, width, height, alt_text, caption, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, filename, storageKey, guessMimeType(storageKey), 180000, 960, 720, altText, '', now)
    .run();

  const resolved = await db
    .prepare('SELECT id FROM media WHERE storage_key = ? LIMIT 1')
    .bind(storageKey)
    .first<{id: string}>();
  return resolved?.id ?? id;
}

async function ensureServicesCatalogSeed(db: CmsD1Database): Promise<void> {
  const marker = await db
    .prepare('SELECT value FROM settings WHERE key = ? LIMIT 1')
    .bind('services_cms_seeded')
    .first<{value: string}>();
  if (marker?.value) return;

  // Confirm tables exist before attempting seed (handles pre-migration environments safely)
  const tableCheck = await db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'services' LIMIT 1")
    .first<{name: string}>();
  if (!tableCheck?.name) return;

  const now = '2026-12-22T00:00:00.000Z';
  const existingCount = await db
    .prepare('SELECT COUNT(*) as cnt FROM services')
    .first<{cnt: number}>();

  if ((existingCount?.cnt ?? 0) === 0) {
    // Register service images into media table and map slug -> media_id
    const mainMediaBySlug = new Map<string, string>();
    for (const srv of SERVICES_CATALOG) {
      const mediaId = await ensureLocalAssetMediaRow(db, srv.image, srv.imageAlt, now);
      if (mediaId) {
        mainMediaBySlug.set(srv.slug, mediaId);
      }
    }

    // Create initial service categories
    for (const cat of INITIAL_SERVICE_CATEGORIES) {
      const coverMediaId = mainMediaBySlug.get(cat.cover_slug) ?? null;
      const coverSrv = SERVICES_CATALOG.find((s) => s.slug === cat.cover_slug);
      await db
        .prepare(
          `INSERT OR IGNORE INTO service_categories
           (id, name, slug, description, cover_image_id, cover_image_alt, enabled, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
        )
        .bind(
          cat.id,
          cat.name,
          cat.slug,
          cat.description,
          coverMediaId,
          coverSrv?.imageAlt || cat.name,
          cat.sort_order,
          now,
          now,
        )
        .run();
    }

    // Migrate each existing service preserving all fields & gallery photos
    const catOrderCounter = new Map<string, number>();
    for (const srv of SERVICES_CATALOG) {
      const categoryId = SERVICE_CATEGORY_MAP[srv.slug] || INITIAL_SERVICE_CATEGORIES[0].id;
      const sortOrder = catOrderCounter.get(categoryId) ?? 0;
      catOrderCounter.set(categoryId, sortOrder + 1);

      const mainImageId = mainMediaBySlug.get(srv.slug) ?? null;
      const galleryEntries: Array<{mediaId: string; alt_text: string; caption: string}> = [];
      for (const g of srv.gallery) {
        const gMediaId = await ensureLocalAssetMediaRow(db, g.src, g.alt, now);
        if (gMediaId) {
          galleryEntries.push({
            mediaId: gMediaId,
            alt_text: g.alt,
            caption: '',
          });
        }
      }

      const contentDoc: TipTapDoc = {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{type: 'text', text: srv.overview}],
          },
        ],
      };

      await db
        .prepare(
          `INSERT OR IGNORE INTO services
           (id, category_id, title, short_title, slug, short_description, content_json,
            main_image_id, main_image_alt, gallery_json, embedded_media_json,
            deliverables_json, ideal_for_json, status, sort_order, published_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, 'published', ?, ?, ?, ?)`,
        )
        .bind(
          `srv-${srv.slug}`,
          categoryId,
          srv.title,
          srv.shortTitle,
          srv.slug,
          srv.summary,
          JSON.stringify(contentDoc),
          mainImageId,
          srv.imageAlt,
          JSON.stringify(galleryEntries),
          JSON.stringify(srv.deliverables),
          JSON.stringify(srv.idealFor),
          sortOrder,
          now,
          now,
          now,
        )
        .run();
    }
  }

  // Persist default services page settings only if absent
  const defaultPageSettings = {
    eyebrow: 'Our Services',
    heading: 'What We Do',
    description: 'Complete event management and production solutions, from concept to execution.',
    hero_image_id: null,
    hero_image_alt: '',
    category_display_mode: 'grouped',
    show_category_covers: false,
    services_section_heading: '',
    services_section_description: '',
    closing_heading: "Planning an event? Let's make it happen.",
    closing_cta_label: 'Discuss Your Event',
    closing_cta_href: '/contact',
  };
  await db
    .prepare(
      `INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)`,
    )
    .bind('services_page_settings', JSON.stringify(defaultPageSettings), now)
    .run();

  await db
    .prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind('services_cms_seeded', '1', now)
    .run();
}

export async function ensureInitialEditorialSeed(db: CmsD1Database): Promise<void> {
  if (localSeedCheckDone) return;

  try {
    const now = '2026-12-10T09:30:00.000Z';

    // Always ensure verified brochure media entries exist (INSERT OR IGNORE is safe & idempotent)
    for (const m of BROCHURE_MEDIA_SEEDS) {
      await db
        .prepare(
          `INSERT OR IGNORE INTO media (id, filename, storage_key, mime_type, file_size, width, height, alt_text, caption, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          m.id,
          m.filename,
          m.storage_key,
          m.mime_type,
          m.file_size,
          m.width,
          m.height,
          m.alt_text,
          m.caption,
          now,
        )
        .run();
    }

    // One-time safe migration of existing services catalog into D1
    await ensureServicesCatalogSeed(db);

    // Blog posts are never auto-seeded; the CMS database is the single source of truth.
    localSeedCheckDone = true;
  } catch (err) {
    console.warn('[CMS Seed] Skipped initial seed:', err);
  }
}
