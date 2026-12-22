import type {CmsD1Database} from './types.ts';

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

export async function ensureInitialEditorialSeed(db: CmsD1Database): Promise<void> {
  if (localSeedCheckDone) return;
  localSeedCheckDone = true;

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

    // Blog posts are never auto-seeded; the CMS database is the single source of truth.
  } catch (err) {
    console.warn('[CMS Seed] Skipped initial seed:', err);
  }
}
