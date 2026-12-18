import type {CmsD1Database} from './types.ts';

let localSeedCheckDone = false;

export async function ensureInitialEditorialSeed(db: CmsD1Database): Promise<void> {
  if (localSeedCheckDone) return;
  localSeedCheckDone = true;

  try {
    const marker = await db
      .prepare('SELECT value FROM settings WHERE key = ?')
      .bind('cms_seeded')
      .first<{value: string}>();
    if (marker?.value === '1') {
      return;
    }

    const postCount = await db
      .prepare('SELECT COUNT(*) as total FROM posts')
      .first<{total: number}>();
    if ((postCount?.total ?? 0) > 0) {
      await db
        .prepare(
          'INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO NOTHING',
        )
        .bind('cms_seeded', '1', new Date().toISOString())
        .run();
      return;
    }

    const now = '2026-12-10T09:30:00.000Z';
    const secondPublished = '2026-12-02T11:00:00.000Z';

    // Register existing brochure photographs as verified editorial media records
    const mediaRows = [
      {
        id: 'media-seed-akamai',
        filename: 'akamai_summit.jpg',
        storage_key: 'assets/brochure/akamai_summit.jpg',
        mime_type: 'image/jpeg',
        file_size: 245000,
        width: 1600,
        height: 900,
        alt_text: '90-degree wrap-around LED keynote stage at the Akamai Digital India Leadership Summit in Bengaluru',
        caption: 'Corner wrap-around LED architecture engineered for the Akamai Digital India Leadership Summit.',
      },
      {
        id: 'media-seed-oppo',
        filename: 'oppo_gratitude_meet.jpg',
        storage_key: 'assets/brochure/oppo_gratitude_meet.jpg',
        mime_type: 'image/jpeg',
        file_size: 218000,
        width: 1600,
        height: 900,
        alt_text: 'OPPO Partner Gratitude Meet gala stage with overhead beam trusses in Karnataka',
        caption: 'Intelligent overhead truss lighting and digital lectern staging for OPPO Karnataka.',
      },
      {
        id: 'media-seed-karnataka',
        filename: 'karnataka_tourism_summit.jpg',
        storage_key: 'assets/brochure/karnataka_tourism_summit.jpg',
        mime_type: 'image/jpeg',
        file_size: 230000,
        width: 1600,
        height: 900,
        alt_text: 'Ministerial delegation and cultural heritage showcase at the Karnataka International Travel Expo',
        caption: 'Official ceremonial stage and VIP protocol hospitality during the Karnataka Travel Expo.',
      },
    ];

    for (const m of mediaRows) {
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

    const article1Doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Designing an executive summit stage inside a traditional hotel ballroom presents an immediate architectural tension: how to surround more than six hundred delegates with panoramic visual storytelling without obstructing sightlines or sacrificing acoustic warmth.',
            },
          ],
        },
        {
          type: 'heading',
          attrs: {level: 2},
          content: [{type: 'text', text: 'Engineering the 90-Degree Wrap-Around Canvas'}],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'For the Akamai Digital India Leadership Summit in Bengaluru, our production architecture team anchored the room on a diagonal axis. By bridging two fine-pitch LED walls across a seamless 90-degree mitered corner, keynote speakers stepped directly inside a living Indian skyline projection rather than standing in front of a flat screen.',
            },
          ],
        },
        {
          type: 'image',
          attrs: {
            src: '/assets/brochure/akamai_summit.jpg',
            alt: '90-degree wrap-around LED keynote stage at the Akamai Digital India Leadership Summit',
            caption: 'Brushed-gold step risers and recessed perimeter illumination framed the corner keynote deck.',
          },
        },
        {
          type: 'blockquote',
          content: [
            {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: 'Every millimeter of stage trim, cable concealment, and delegate circulation was mapped before load-in so the ballroom felt effortless on morning arrival.',
                },
              ],
            },
          ],
        },
        {
          type: 'heading',
          attrs: {level: 2},
          content: [{type: 'text', text: 'From Registration Desk to Closing Gala'}],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [{type: 'text', text: 'High-speed QR registration desks and backlit LED wayfinding totems across pre-function foyers.'}],
                },
              ],
            },
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [{type: 'text', text: 'Chauffeur-driven VIP ground transport coordinated synchronously with airport arrivals.'}],
                },
              ],
            },
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [{type: 'text', text: 'Bespoke corporate gifting hampers presented during the evening awards plenary.'}],
                },
              ],
            },
          ],
        },
      ],
    };

    const article2Doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Multi-city brand roadshows and state tourism expos demand tight harmonization between artistic direction, ministerial protocol, and reliable technical rigging across venues.',
            },
          ],
        },
        {
          type: 'heading',
          attrs: {level: 2},
          content: [{type: 'text', text: 'Protocol Precision & Stagecraft in Karnataka'}],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Across Karnataka Tourism Ministerial Summits and OPPO Channel Partner Galas, White Horse Productions paired traditional cultural showcases—from Yakshagana and Kathakali ensembles to classical percussionists—with precision lighting queues and custom exhibition pavilions.',
            },
          ],
        },
        {
          type: 'image',
          attrs: {
            src: '/assets/brochure/karnataka_tourism_summit.jpg',
            alt: 'Ministerial delegation at Karnataka Tourism Summit',
            caption: 'Ceremonial welcome and international buyer hospitality in Bengaluru.',
          },
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Whether orchestrating a diplomatic pavilion or an international MICE leadership offsite across Singapore, Dubai, Sri Lanka, or Europe, our five-stage workflow keeps creative concepting and on-ground execution under one roof.',
            },
          ],
        },
      ],
    };

    await db
      .prepare(
        `INSERT OR IGNORE INTO posts (
          id, title, slug, excerpt, content_json, featured_image_id, gallery_json,
          status, author, seo_title, seo_description, canonical_url, og_title, og_description,
          og_image_id, allow_indexing, published_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        'post-seed-akamai-stage-architecture',
        'Architectural LED Staging for the Akamai Digital India Leadership Summit',
        'architectural-led-staging-akamai-digital-india-summit',
        'Inside the 90-degree corner wrap-around LED stage, warm gold edge lighting, and turnkey delegate flow built in Bengaluru.',
        JSON.stringify(article1Doc),
        'media-seed-akamai',
        JSON.stringify(['media-seed-akamai', 'media-seed-oppo']),
        'published',
        'White Horse Productions',
        'Architectural LED Staging: Akamai Digital India Summit — White Horse Productions',
        'How White Horse Productions engineered a 90-degree wrap-around LED keynote stage and full delegate hospitality in Bengaluru.',
        '',
        'Architectural LED Staging for Akamai Digital India Summit',
        'Inside our corner wrap-around LED stage design and executive conference production in Bengaluru.',
        'media-seed-akamai',
        1,
        now,
        now,
        now,
      )
      .run();

    await db
      .prepare(
        `INSERT OR IGNORE INTO posts (
          id, title, slug, excerpt, content_json, featured_image_id, gallery_json,
          status, author, seo_title, seo_description, canonical_url, og_title, og_description,
          og_image_id, allow_indexing, published_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        'post-seed-karnataka-protocol-gala',
        'Blending Cultural Heritage & High-Tech Galas Across Karnataka',
        'blending-cultural-heritage-and-high-tech-galas-karnataka',
        'From ministerial tourism summits to OPPO channel partner award nights, a look at orchestrating protocol, folk performance, and grand rigging.',
        JSON.stringify(article2Doc),
        'media-seed-karnataka',
        JSON.stringify(['media-seed-karnataka', 'media-seed-oppo']),
        'published',
        'White Horse Productions',
        'Cultural Heritage & Gala Production in Karnataka — White Horse Productions',
        'Behind the scenes of Karnataka government summits and flagship corporate partner galas crafted by White Horse Productions.',
        '',
        'Blending Cultural Heritage & High-Tech Galas Across Karnataka',
        'Orchestrating ministerial protocol, heritage performers, and intelligent lighting rigs across Karnataka.',
        'media-seed-karnataka',
        1,
        secondPublished,
        secondPublished,
        secondPublished,
      )
      .run();

    await db
      .prepare('INSERT OR IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)')
      .bind('post-seed-akamai-stage-architecture', 'cat-corporate-events')
      .run();
    await db
      .prepare('INSERT OR IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)')
      .bind('post-seed-akamai-stage-architecture', 'cat-event-production')
      .run();
    await db
      .prepare('INSERT OR IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)')
      .bind('post-seed-karnataka-protocol-gala', 'cat-government-events')
      .run();
    await db
      .prepare('INSERT OR IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)')
      .bind('post-seed-karnataka-protocol-gala', 'cat-brand-activations')
      .run();

    await db
      .prepare(
        'INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
      )
      .bind('cms_seeded', '1', now)
      .run();
  } catch (err) {
    console.warn('[CMS Seed] Skipped initial seed:', err);
  }
}
