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

    // Register editorial publication cover assets for Blog announcements and guides
    const mediaRows = [
      {
        id: 'media-seed-mice-update',
        filename: 'cover_2.jpg',
        storage_key: 'assets/brochure/covers/cover_2.jpg',
        mime_type: 'image/jpeg',
        file_size: 215000,
        width: 1600,
        height: 900,
        alt_text: 'International MICE corporate retreat & destination briefing by White Horse Productions',
        caption: 'Expanded 2027 International MICE network across Asia, the Middle East, and Europe.',
      },
      {
        id: 'media-seed-logistics-guide',
        filename: 'cover_6.jpg',
        storage_key: 'assets/brochure/covers/cover_6.jpg',
        mime_type: 'image/jpeg',
        file_size: 205000,
        width: 1600,
        height: 900,
        alt_text: 'Executive event hospitality, delegate kits, and turnkey production planning update',
        caption: 'Venue coordination, VIP fleet scheduling, and corporate hamper dispatch workflow.',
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
              text: 'Ahead of the 2027 corporate planning calendar, White Horse Productions is expanding our dedicated International MICE (Meetings, Incentives, Conferences, and Exhibitions) coordination desk in Bengaluru to support multi-country leadership summits.',
            },
          ],
        },
        {
          type: 'heading',
          attrs: {level: 2},
          content: [{type: 'text', text: 'Eight Priority Corridors for 2027'}],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Enterprise teams organizing incentive offsites and regional dealer meets can now book consolidated hotel blocks, diplomatic clearances, AV equipment sourcing, and on-ground transport across Singapore, Dubai, Sri Lanka, Thailand, Europe, the United Kingdom, Malaysia, and Bhutan.',
            },
          ],
        },
        {
          type: 'blockquote',
          content: [
            {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: 'Having one studio accountable from flight arrival schedules in Bengaluru to ballroom staging overseas eliminates cross-vendor delays.',
                },
              ],
            },
          ],
        },
        {
          type: 'heading',
          attrs: {level: 2},
          content: [{type: 'text', text: 'Booking Windows & Consultation Timelines'}],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    {
                      type: 'text',
                      text: 'Regional offsites (100–400 delegates): recommended 8 to 12 weeks prior to departure.',
                    },
                  ],
                },
              ],
            },
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    {
                      type: 'text',
                      text: 'Multi-day convention & gala programs: venue locks and custom stage fabrication open 14 to 20 weeks in advance.',
                    },
                  ],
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
              text: 'Whether preparing a national executive conference or an intimate VIP dinner, the smoothest show days are won weeks earlier in venue auditing, chauffeur dispatch timing, and delegate kit assembly.',
            },
          ],
        },
        {
          type: 'heading',
          attrs: {level: 2},
          content: [{type: 'text', text: 'Three Operational Updates for 2027'}],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    {
                      type: 'text',
                      text: 'Unified Registration & Airport Fleet Tracking: Synced QR check-ins tied directly to hotel room drops and VIP car assignments.',
                    },
                  ],
                },
              ],
            },
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    {
                      type: 'text',
                      text: 'Sustainable Delegate Gifting Options: New bamboo, cork, copperware, and woven jute hampers available for 7-to-15-day custom turnaround.',
                    },
                  ],
                },
              ],
            },
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [
                    {
                      type: 'text',
                      text: 'Acoustic & Sightline Pre-Audits: Mandatory pre-rig ballrooms checks conducted prior to stage CAD lock.',
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Contact our Cunningham Road production desk to schedule a preliminary venue walkthrough or request our updated 2027 capabilities dossier.',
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
        'post-seed-global-mice-expansion-2027',
        '2027 International MICE Desk & Global Venue Network Announcement',
        '2027-international-mice-desk-global-venue-network',
        'White Horse Productions expands dedicated corporate retreat and international conference operations across Singapore, Dubai, Europe, UK, and Southeast Asia.',
        JSON.stringify(article1Doc),
        'media-seed-mice-update',
        JSON.stringify(['media-seed-mice-update', 'media-seed-logistics-guide']),
        'published',
        'White Horse Productions',
        '2027 International MICE Desk Announcement — White Horse Productions',
        'Expanded international corporate conference, retreat, and MICE logistics coverage across eight global corridors.',
        '',
        '2027 International MICE Desk & Global Venue Network Announcement',
        'Expanded global venue sourcing and turnkey corporate retreat coordination from Bengaluru.',
        'media-seed-mice-update',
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
        'post-seed-executive-event-logistics-guide',
        'Executive Event Planning Updates: Venue Audits, Fleet Timing & Sustainable Gifting',
        'executive-event-planning-venue-audits-fleet-gifting',
        'Operational updates from our Bengaluru production team covering synchronized VIP transfers, ballroom pre-rig checks, and eco-friendly corporate hampers.',
        JSON.stringify(article2Doc),
        'media-seed-logistics-guide',
        JSON.stringify(['media-seed-logistics-guide', 'media-seed-mice-update']),
        'published',
        'White Horse Productions',
        'Executive Event Planning & Logistics Updates — White Horse Productions',
        'Key pre-event planning workflows covering VIP airport fleets, acoustic venue audits, and corporate gifting fulfillment.',
        '',
        'Executive Event Planning Updates: Venue Audits & Sustainable Gifting',
        'Key pre-event workflows from our Bengaluru event management and logistics desk.',
        'media-seed-logistics-guide',
        1,
        secondPublished,
        secondPublished,
        secondPublished,
      )
      .run();

    await db
      .prepare('INSERT OR IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)')
      .bind('post-seed-global-mice-expansion-2027', 'cat-international-mice')
      .run();
    await db
      .prepare('INSERT OR IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)')
      .bind('post-seed-global-mice-expansion-2027', 'cat-industry-insights')
      .run();
    await db
      .prepare('INSERT OR IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)')
      .bind('post-seed-executive-event-logistics-guide', 'cat-corporate-events')
      .run();
    await db
      .prepare('INSERT OR IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)')
      .bind('post-seed-executive-event-logistics-guide', 'cat-event-production')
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
