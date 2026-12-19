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

const PORTFOLIO_SEEDS = [
  {
    id: 'proj-akamai-summit',
    title: 'Akamai Digital India Leadership Summit',
    slug: 'akamai-digital-india-summit',
    category: 'Corporate & MICE',
    client_name: 'Akamai Technologies',
    location: 'Bengaluru, India',
    event_date: 'Corporate Stage Execution',
    guests: '600+ Delegates',
    summary:
      'Corner wrap-around architectural LED stage with illuminated perimeter step risers and bespoke Indian skyline projection graphics for Akamai leadership.',
    challenge:
      'Deliver a high-impact panoramic keynote environment in a hotel ballroom that wraps around the audience while keeping stage sightlines unobstructed.',
    execution:
      'Engineered a seamless 90-degree corner LED wall paired with warm gold LED edge-lit tiered steps, low-profile stage monitors, and synchronized keynote graphics.',
    services_executed: ['Stage and event production', 'LED walls and visual displays', 'Conferences and conventions'],
    metrics: [
      {label: 'Stage Footprint', value: '90° Wrap LED'},
      {label: 'Execution Flow', value: 'Turnkey'},
      {label: 'On-Ground Crew', value: 'End-to-End'},
    ],
    technical_specs: [
      'Seamless dual-wall fine-pitch LED canvas with custom regional skyline visuals',
      'Gold edge-lit stepped stage platform with concealed cable routing',
      'Integrated registration desk, LED standees, and VIP speaker hospitality',
    ],
    featured_storage_key: 'assets/brochure/akamai_summit.jpg',
    gallery_storage_keys: [
      'assets/brochure/akamai_summit.jpg',
      'assets/brochure/credai_conclave.jpg',
      'assets/brochure/oppo_luminous_launch.jpg',
    ],
    video_label: '90° Wrap LED Stage Reel',
    video_duration: '01:45',
    video_poster_storage_key: 'assets/brochure/akamai_summit.jpg',
    status: 'published',
    is_featured: 1,
    sort_order: 1,
    seo_title: 'Akamai Digital India Leadership Summit — Case Study | White Horse Productions',
    seo_description:
      'Architectural 90-degree wrap-around LED stage and turnkey corporate summit execution engineered for Akamai Technologies in Bengaluru.',
  },
  {
    id: 'proj-oppo-gratitude',
    title: "OPPO Partner's Gratitude Meet — Karnataka",
    slug: 'oppo-partners-gratitude-meet',
    category: 'Brand Launches',
    client_name: 'OPPO Karnataka',
    location: 'Karnataka, India',
    event_date: '2024 Gala & Awards',
    guests: '500+ Channel Partners',
    summary:
      'High-energy recognition gala and awards night featuring golden laurel stage graphics, sweeping aerial light beams, and a custom digital lectern.',
    challenge:
      'Transform a multi-regional channel partner gathering into a cohesive luxury awards production celebrating top Karnataka distributors.',
    execution:
      'Designed an immersive wide-format crimson and brushed-gold stage backdrop, digital podium branding, intelligent moving-head lighting truss, and choreographed award handoffs.',
    services_executed: ['Award ceremonies', 'Audio and lighting', 'Event planning and management'],
    metrics: [
      {label: 'Production Scope', value: 'Full Show'},
      {label: 'Lighting Rig', value: 'Aerial Beam Array'},
      {label: 'Venue Setup', value: 'Gala Ballroom'},
    ],
    technical_specs: [
      'Custom digital podium with synchronized stage branding',
      'Overhead box-truss intelligent beam & wash fixture array',
      'End-to-end delegate registration, hospitality, and corporate gifting',
    ],
    featured_storage_key: 'assets/brochure/oppo_gratitude_meet.jpg',
    gallery_storage_keys: [
      'assets/brochure/oppo_gratitude_meet.jpg',
      'assets/brochure/oppo_luminous_launch.jpg',
      'assets/brochure/concert_light_array.jpg',
    ],
    video_label: 'Gala & Aerial Beam Highlight',
    video_duration: '02:10',
    video_poster_storage_key: 'assets/brochure/oppo_gratitude_meet.jpg',
    status: 'published',
    is_featured: 1,
    sort_order: 2,
    seo_title: "OPPO Partner's Gratitude Meet Karnataka — Case Study | White Horse Productions",
    seo_description:
      'Turnkey gala stage design, aerial beam lighting array, and award ceremony choreography for OPPO Karnataka channel partners.',
  },
  {
    id: 'proj-vivo-v25',
    title: 'Vivo V25 Pro & Elite Champions Night',
    slug: 'vivo-v25-pro-celebrity-unveil',
    category: 'Brand Launches',
    client_name: 'Vivo Mobile India',
    location: 'Rajasthan & Bengaluru',
    event_date: 'Flagship Unveil & Awards',
    guests: '450+ Guests & Press',
    summary:
      'Celebrity-anchored smartphone unveil featuring checkered press backdrops, red-carpet welcome stanchions, and the Vivo Elite Champions Night awards.',
    challenge:
      'Coordinate high-profile celebrity talent, media interviews, and a flagship product reveal alongside a formal Champions Night awards banquet.',
    execution:
      'Managed end-to-end celebrity hospitality, custom checkered step-and-repeat press wall, red-carpet arrival corridor, and main-stage product launch cues.',
    services_executed: ['Brand activations', 'Award ceremonies', 'Stage and event production'],
    metrics: [
      {label: 'Talent Management', value: 'Celebrity Guest'},
      {label: 'Press Zone', value: 'Checkered Wall'},
      {label: 'Awards Gala', value: 'Champions Night'},
    ],
    technical_specs: [
      'Custom checkered media backdrop with dedicated press lighting',
      'Celebrity artist management, VIP transfers, and security coordination',
      'Synchronized main-stage reveal and trophy presentation choreography',
    ],
    featured_storage_key: 'assets/brochure/vivo_v25_unveil.jpg',
    gallery_storage_keys: [
      'assets/brochure/vivo_v25_unveil.jpg',
      'assets/brochure/oppo_luminous_launch.jpg',
      'assets/brochure/oppo_gratitude_meet.jpg',
    ],
    video_label: '',
    video_duration: '',
    video_poster_storage_key: null,
    status: 'published',
    is_featured: 1,
    sort_order: 3,
    seo_title: 'Vivo V25 Pro & Elite Champions Night — Case Study | White Horse Productions',
    seo_description:
      'Celebrity-hosted smartphone launch, press backdrop engineering, and awards banquet delivered for Vivo Mobile India.',
  },
  {
    id: 'proj-credai-conclave',
    title: 'CREDAI Conclave & Business Leadership Series',
    slug: 'credai-conclave-series',
    category: 'Corporate & MICE',
    client_name: 'CREDAI Conclave Partners',
    location: 'Bengaluru, India',
    event_date: 'Industry Conclave',
    guests: '750+ Industry Leaders',
    summary:
      'Grand ballroom industry conclave featuring panoramic central LED projection, framed sponsor identity walls, and executive panel staging.',
    challenge:
      'Support high-level real estate leadership panels and multi-sponsor brand visibility inside a chandeliered convention ballroom.',
    execution:
      'Constructed a balanced wide-span stage with dual angled partner wings, crisp panel audio reinforcement, and synchronized keynote switching.',
    services_executed: ['Conferences and conventions', 'Corporate events', 'LED walls and visual displays'],
    metrics: [
      {label: 'Audience Scale', value: '750+ Leaders'},
      {label: 'Stage Span', value: 'Wide Panoramic'},
      {label: 'Ground Logistics', value: 'Full Fleet'},
    ],
    technical_specs: [
      'Central high-brightness LED screen flanked by backlit sponsor pillars',
      'Multi-seat executive panel lounge and monitor wedges',
      'Full airport transfer, chauffeur fleet, and badge registration support',
    ],
    featured_storage_key: 'assets/brochure/credai_conclave.jpg',
    gallery_storage_keys: [
      'assets/brochure/credai_conclave.jpg',
      'assets/brochure/akamai_summit.jpg',
      'assets/brochure/karnataka_tourism_summit.jpg',
    ],
    video_label: '',
    video_duration: '',
    video_poster_storage_key: null,
    status: 'published',
    is_featured: 0,
    sort_order: 4,
    seo_title: 'CREDAI Conclave & Leadership Series — Case Study | White Horse Productions',
    seo_description:
      'Wide-span convention stage, sponsor identity architecture, and full delegate fleet management for CREDAI Conclave in Bengaluru.',
  },
  {
    id: 'proj-karnataka-tourism',
    title: 'Incredible India & Karnataka Tourism Conclave',
    slug: 'incredible-india-karnataka-tourism',
    category: 'Cultural & Heritage',
    client_name: 'Karnataka Tourism & Ministry of Tourism',
    location: 'Bengaluru, Karnataka',
    event_date: 'International Tourism Summit',
    guests: '900+ Global Delegates',
    summary:
      'International tourism showcase uniting Ministry of Tourism exhibition pavilions, traditional Mysuru cultural welcomes, and live classical performances.',
    challenge:
      'Host international delegates and dignitaries with authentic Karnataka cultural warmth alongside large-scale exhibition stalls and ministerial briefings.',
    execution:
      'Delivered complete venue management, bespoke exhibition pavilions for Incredible India and the Golden Chariot Luxury Train, cultural troupe programming, and delegate logistics.',
    services_executed: ['Government events', 'Cultural and entertainment events', 'Event planning and management'],
    metrics: [
      {label: 'Delegate Reach', value: 'International'},
      {label: 'Exhibition Stalls', value: 'Custom Built'},
      {label: 'Cultural Acts', value: 'Folk & Classical'},
    ],
    technical_specs: [
      'Custom architectural exhibition booths for tourism and hospitality brands',
      'Traditional Mysuru Petha delegate welcome & ministerial stage protocol',
      'Multi-act cultural stage featuring Dollu Kunitha and classical ensembles',
    ],
    featured_storage_key: 'assets/brochure/karnataka_tourism_summit.jpg',
    gallery_storage_keys: [
      'assets/brochure/karnataka_tourism_summit.jpg',
      'assets/brochure/credai_conclave.jpg',
      'assets/brochure/akamai_summit.jpg',
    ],
    video_label: '',
    video_duration: '',
    video_poster_storage_key: null,
    status: 'published',
    is_featured: 0,
    sort_order: 5,
    seo_title: 'Incredible India & Karnataka Tourism Conclave — Case Study | White Horse Productions',
    seo_description:
      'Ministry of Tourism exhibition pavilions, ministerial protocol hospitality, and Karnataka cultural programming for 900+ international delegates.',
  },
  {
    id: 'proj-live-festival-pyro',
    title: 'Live Music Festival & Pyrotechnic Stage Production',
    slug: 'live-festival-pyro-concert',
    category: 'Concerts & Live Shows',
    client_name: 'Festival & Corporate Entertainment Clients',
    location: 'Bengaluru & Destination Venues',
    event_date: 'Live Show Production',
    guests: '3,500+ Attendees',
    summary:
      'Full-scale outdoor concert and festival stage featuring heavy-duty truss rigging, CO2 cryo jets, golden confetti cannons, and live artist direction.',
    challenge:
      'Execute a high-energy multi-artist live concert outdoors with synchronized pyrotechnic effects, line-array sound coverage, and safe crowd management.',
    execution:
      'Built an outdoor festival main stage with dual-side LED screens, synchronized CO2 plumes, aerial confetti bursts, and full artist & backstage coordination.',
    services_executed: ['Cultural and entertainment events', 'Audio and lighting', 'Stage and event production'],
    metrics: [
      {label: 'Crowd Capacity', value: '3,500+ Guests'},
      {label: 'SFX Package', value: 'CO2 & Confetti'},
      {label: 'Artist Lineup', value: 'Live Bands & DJs'},
    ],
    technical_specs: [
      'Outdoor aluminum roof truss with flown line-array audio stacks',
      'Synchronized CO2 cryo jets, streamer cannons, and aerial stage washes',
      'Artist greenroom hospitality, talent logistics, and safety perimeter',
    ],
    featured_storage_key: 'assets/brochure/live_confetti_concert.jpg',
    gallery_storage_keys: [
      'assets/brochure/live_confetti_concert.jpg',
      'assets/brochure/festival_pyro_finale.jpg',
      'assets/brochure/concert_light_array.jpg',
    ],
    video_label: 'Live Pyro & Confetti Showreel',
    video_duration: '02:35',
    video_poster_storage_key: 'assets/brochure/festival_pyro_finale.jpg',
    status: 'published',
    is_featured: 0,
    sort_order: 6,
    seo_title: 'Live Music Festival & Pyrotechnic Stage — Case Study | White Horse Productions',
    seo_description:
      'Outdoor concert roof trussing, flown line-array sound, CO2 cryo SFX, and artist hospitality for 3,500+ attendees.',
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

    // Seed Portfolio Projects once if empty and portfolio_seeded != '1'
    const portfolioMarker = await db
      .prepare('SELECT value FROM settings WHERE key = ?')
      .bind('portfolio_seeded')
      .first<{value: string}>();

    if (portfolioMarker?.value !== '1') {
      const mediaRows = await db
        .prepare('SELECT id, storage_key FROM media')
        .all<{id: string; storage_key: string}>();
      const mediaByKey = new Map(mediaRows.results.map((r) => [r.storage_key, r.id]));

      const projCount = await db
        .prepare('SELECT COUNT(*) as total FROM portfolio_projects')
        .first<{total: number}>();

      if ((projCount?.total ?? 0) === 0) {
        for (const p of PORTFOLIO_SEEDS) {
          const featuredId = mediaByKey.get(p.featured_storage_key) ?? null;
          const galleryIds = p.gallery_storage_keys
            .map((k) => mediaByKey.get(k))
            .filter((id): id is string => Boolean(id));
          const posterId = p.video_poster_storage_key
            ? mediaByKey.get(p.video_poster_storage_key) ?? null
            : null;

          await db
            .prepare(
              `INSERT OR IGNORE INTO portfolio_projects (
                id, title, slug, category, client_name, location, event_date, guests,
                summary, challenge, execution, services_executed_json, metrics_json, technical_specs_json,
                featured_image_id, gallery_json, video_label, video_duration, video_poster_id,
                status, is_featured, sort_order, seo_title, seo_description, created_at, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            )
            .bind(
              p.id,
              p.title,
              p.slug,
              p.category,
              p.client_name,
              p.location,
              p.event_date,
              p.guests,
              p.summary,
              p.challenge,
              p.execution,
              JSON.stringify(p.services_executed),
              JSON.stringify(p.metrics),
              JSON.stringify(p.technical_specs),
              featuredId,
              JSON.stringify(galleryIds),
              p.video_label,
              p.video_duration,
              posterId,
              p.status,
              p.is_featured,
              p.sort_order,
              p.seo_title,
              p.seo_description,
              now,
              now,
            )
            .run();
        }
      }

      await db
        .prepare(
          'INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
        )
        .bind('portfolio_seeded', '1', now)
        .run();
    }
  } catch (err) {
    console.warn('[CMS Seed] Skipped initial seed:', err);
  }
}
