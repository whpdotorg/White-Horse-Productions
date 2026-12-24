import {
  getSettingWithMeta,
  hydrateMediaByIdMap,
  recordStructuredAuditLog,
  upsertSettingOptimistic,
  validateExpectedUpdatedAt,
  validateMediaIds,
} from './cmsService.ts';
import {sanitizeCanonicalUrl, sanitizeTipTapDoc} from './security.ts';
import type {
  AboutContent,
  AboutContentInput,
  AboutMediaSlot,
  AboutMediaSlotInput,
  AboutWhyUsItem,
  CmsD1Database,
  MediaRecord,
  TipTapDoc,
} from './types.ts';

export const ABOUT_CONTENT_KEY = 'about_content';

export const DEFAULT_ABOUT_CANONICAL_URL = 'https://whitehorseproductions.org/about';

export const EMPTY_TIPTAP_DOC: TipTapDoc = {
  type: 'doc',
  content: [],
};

/**
 * Approved company copy reused from the existing homepage defaults.
 * Founder designation and biography remain intentionally empty until entered in CMS.
 */
export const DEFAULT_ABOUT_INPUT: AboutContentInput = {
  intro: {
    heading: 'About Us',
    company_intro:
      'White Horse Productions is a Bengaluru-based event management company creating exceptional experiences through creativity, precision and thoughtful execution. From corporate gatherings and grand celebrations to large-scale productions, we bring ideas to life with attention to every detail.',
    highlighted_statement: 'Crafting Beyond Imagination. Perfecting Every Detail.',
    vision_heading: 'Our Vision',
    vision_description:
      'To create experiences that connect, engage, and evolve. We blend innovation with flawless execution to turn ideas into impact. Our vision is to make every event a story that inspires and endures.',
    why_us_heading: 'Why Us?',
    why_us_items: [
      {
        id: 'proven-expertise',
        title: 'Proven Expertise',
        description: 'Years of experience in delivering premium, high-impact events.',
      },
      {
        id: 'creative-excellence',
        title: 'Creative Excellence',
        description: 'Innovative concepts crafted to inspire and engage.',
      },
      {
        id: 'luxury-precision',
        title: 'Luxury & Precision',
        description: 'Impeccable attention to detail for a seamless, world-class experience.',
      },
    ],
  },
  team: {
    enabled: true,
    heading: 'Our Team',
    description: '',
    photo: {
      media_id: null,
      alt_text: '',
    },
  },
  founder: {
    enabled: true,
    heading: 'Our Founder',
    name: 'Akshay',
    designation: '',
    biography_json: {type: 'doc', content: []},
    photo: {
      media_id: null,
      alt_text: '',
    },
  },
  seo: {
    seo_title: 'About Us | White Horse Productions',
    seo_description:
      'White Horse Productions is a Bengaluru-based event management and production company delivering corporate, government and large-scale experiences with creativity and precision.',
    canonical_url: DEFAULT_ABOUT_CANONICAL_URL,
    og_image_id: null,
  },
};

function cloneDefaultAboutInput(): AboutContentInput {
  return {
    intro: {
      ...DEFAULT_ABOUT_INPUT.intro,
      why_us_items: DEFAULT_ABOUT_INPUT.intro.why_us_items.map((item) => ({...item})),
    },
    team: {
      ...DEFAULT_ABOUT_INPUT.team,
      photo: {...DEFAULT_ABOUT_INPUT.team.photo},
    },
    founder: {
      ...DEFAULT_ABOUT_INPUT.founder,
      biography_json: {type: 'doc', content: []},
      photo: {...DEFAULT_ABOUT_INPUT.founder.photo},
    },
    seo: {
      ...DEFAULT_ABOUT_INPUT.seo,
    },
  };
}

function sanitizeText(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  return val.replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

function sanitizeNullableId(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, 128) : null;
}

function sanitizeMediaSlot(raw: unknown, fallback: AboutMediaSlotInput): AboutMediaSlotInput {
  if (!raw || typeof raw !== 'object') return {...fallback};
  const obj = raw as Record<string, unknown>;
  return {
    media_id: 'media_id' in obj ? sanitizeNullableId(obj.media_id) : fallback.media_id,
    alt_text: 'alt_text' in obj ? sanitizeText(obj.alt_text, fallback.alt_text, 240) : fallback.alt_text,
  };
}

function sanitizeWhyUsItems(raw: unknown, fallback: AboutWhyUsItem[]): AboutWhyUsItem[] {
  if (!Array.isArray(raw)) return fallback.map((item) => ({...item}));
  const items: AboutWhyUsItem[] = [];
  for (let i = 0; i < Math.min(raw.length, 3); i++) {
    const entry = raw[i];
    const fb = fallback[i] ?? {id: `why-us-${i + 1}`, title: '', description: ''};
    if (!entry || typeof entry !== 'object') {
      items.push({...fb});
      continue;
    }
    const obj = entry as Record<string, unknown>;
    items.push({
      id: sanitizeText(obj.id, fb.id, 80) || fb.id,
      title: 'title' in obj ? sanitizeText(obj.title, fb.title, 120) : fb.title,
      description:
        'description' in obj ? sanitizeText(obj.description, fb.description, 400) : fb.description,
    });
  }
  while (items.length < 3) {
    const fb = fallback[items.length] ?? {
      id: `why-us-${items.length + 1}`,
      title: '',
      description: '',
    };
    items.push({...fb});
  }
  return items;
}

function normalizeAboutInput(
  raw: Record<string, unknown>,
  base: AboutContentInput,
): AboutContentInput {
  const introObj =
    raw.intro && typeof raw.intro === 'object' ? (raw.intro as Record<string, unknown>) : {};
  const teamObj =
    raw.team && typeof raw.team === 'object' ? (raw.team as Record<string, unknown>) : {};
  const founderObj =
    raw.founder && typeof raw.founder === 'object' ? (raw.founder as Record<string, unknown>) : {};
  const seoObj =
    raw.seo && typeof raw.seo === 'object' ? (raw.seo as Record<string, unknown>) : {};

  const bioRaw = 'biography_json' in founderObj ? founderObj.biography_json : base.founder.biography_json;
  const sanitizedBio = sanitizeTipTapDoc(bioRaw);
  const canonicalRaw =
    'canonical_url' in seoObj ? sanitizeCanonicalUrl(seoObj.canonical_url) : base.seo.canonical_url;

  return {
    intro: {
      heading:
        'heading' in introObj
          ? sanitizeText(introObj.heading, base.intro.heading, 120)
          : base.intro.heading,
      company_intro:
        'company_intro' in introObj
          ? sanitizeText(introObj.company_intro, base.intro.company_intro, 2400)
          : base.intro.company_intro,
      highlighted_statement:
        'highlighted_statement' in introObj
          ? sanitizeText(introObj.highlighted_statement, base.intro.highlighted_statement, 240)
          : base.intro.highlighted_statement,
      vision_heading:
        'vision_heading' in introObj
          ? sanitizeText(introObj.vision_heading, base.intro.vision_heading, 120)
          : base.intro.vision_heading,
      vision_description:
        'vision_description' in introObj
          ? sanitizeText(introObj.vision_description, base.intro.vision_description, 1600)
          : base.intro.vision_description,
      why_us_heading:
        'why_us_heading' in introObj
          ? sanitizeText(introObj.why_us_heading, base.intro.why_us_heading, 120)
          : base.intro.why_us_heading,
      why_us_items:
        'why_us_items' in introObj
          ? sanitizeWhyUsItems(introObj.why_us_items, base.intro.why_us_items)
          : base.intro.why_us_items.map((item) => ({...item})),
    },
    team: {
      enabled: typeof teamObj.enabled === 'boolean' ? teamObj.enabled : base.team.enabled,
      heading:
        'heading' in teamObj
          ? sanitizeText(teamObj.heading, base.team.heading, 120)
          : base.team.heading,
      description:
        'description' in teamObj
          ? sanitizeText(teamObj.description, base.team.description, 1600)
          : base.team.description,
      photo:
        'photo' in teamObj ? sanitizeMediaSlot(teamObj.photo, base.team.photo) : {...base.team.photo},
    },
    founder: {
      enabled: typeof founderObj.enabled === 'boolean' ? founderObj.enabled : base.founder.enabled,
      heading:
        'heading' in founderObj
          ? sanitizeText(founderObj.heading, base.founder.heading, 120)
          : base.founder.heading,
      name:
        'name' in founderObj
          ? sanitizeText(founderObj.name, base.founder.name, 120)
          : base.founder.name,
      designation:
        'designation' in founderObj
          ? sanitizeText(founderObj.designation, base.founder.designation, 160)
          : base.founder.designation,
      biography_json: sanitizedBio,
      photo:
        'photo' in founderObj
          ? sanitizeMediaSlot(founderObj.photo, base.founder.photo)
          : {...base.founder.photo},
    },
    seo: {
      seo_title:
        'seo_title' in seoObj
          ? sanitizeText(seoObj.seo_title, base.seo.seo_title, 160)
          : base.seo.seo_title,
      seo_description:
        'seo_description' in seoObj
          ? sanitizeText(seoObj.seo_description, base.seo.seo_description, 320)
          : base.seo.seo_description,
      canonical_url: canonicalRaw || DEFAULT_ABOUT_CANONICAL_URL,
      og_image_id:
        'og_image_id' in seoObj ? sanitizeNullableId(seoObj.og_image_id) : base.seo.og_image_id,
    },
  };
}

export async function readRawAboutInputWithMeta(
  db: CmsD1Database,
): Promise<{input: AboutContentInput; updated_at: string | null}> {
  const row = await getSettingWithMeta(db, ABOUT_CONTENT_KEY);
  const defaults = cloneDefaultAboutInput();
  if (!row?.value) return {input: defaults, updated_at: null};
  try {
    const parsed = JSON.parse(row.value) as Record<string, unknown>;
    return {input: normalizeAboutInput(parsed, defaults), updated_at: row.updated_at || null};
  } catch {
    return {input: defaults, updated_at: row.updated_at || null};
  }
}

function hydrateAboutMediaSlot(
  slot: AboutMediaSlotInput,
  byId: Map<string, MediaRecord>,
): AboutMediaSlot {
  const media = slot.media_id ? byId.get(slot.media_id) ?? null : null;
  if (media) {
    return {
      media_id: media.id,
      alt_text: slot.alt_text || media.alt_text || '',
      media,
      url: media.url,
      missing_media: false,
    };
  }
  if (slot.media_id) {
    // Preserve stored ID if media record is missing so CMS can warn without silent data loss
    return {
      media_id: slot.media_id,
      alt_text: slot.alt_text || '',
      media: null,
      url: null,
      missing_media: true,
    };
  }
  return {
    media_id: null,
    alt_text: slot.alt_text || '',
    media: null,
    url: null,
    missing_media: false,
  };
}

function collectAboutMediaIds(input: AboutContentInput): string[] {
  return Array.from(
    new Set(
      [input.team.photo.media_id, input.founder.photo.media_id, input.seo.og_image_id].filter(
        (id): id is string => typeof id === 'string' && id.trim().length > 0,
      ),
    ),
  );
}

export async function getAboutContent(db: CmsD1Database): Promise<AboutContent> {
  const {input, updated_at} = await readRawAboutInputWithMeta(db);
  const byId = await hydrateMediaByIdMap(db, collectAboutMediaIds(input));
  const ogImage = input.seo.og_image_id ? byId.get(input.seo.og_image_id) ?? null : null;

  return {
    intro: input.intro,
    team: {
      enabled: input.team.enabled,
      heading: input.team.heading,
      description: input.team.description,
      photo: hydrateAboutMediaSlot(input.team.photo, byId),
    },
    founder: {
      enabled: input.founder.enabled,
      heading: input.founder.heading,
      name: input.founder.name,
      designation: input.founder.designation,
      biography_json: input.founder.biography_json,
      photo: hydrateAboutMediaSlot(input.founder.photo, byId),
    },
    seo: {
      seo_title: input.seo.seo_title,
      seo_description: input.seo.seo_description,
      canonical_url: input.seo.canonical_url,
      og_image_id: input.seo.og_image_id,
      og_image: ogImage,
      missing_og_image: Boolean(input.seo.og_image_id && !ogImage),
    },
    updated_at,
  };
}

export async function updateAboutContent(
  db: CmsD1Database,
  patch: Record<string, unknown>,
  administrator: string,
  expectedUpdatedAt?: string | null,
): Promise<
  | {ok: true; about: AboutContent}
  | {ok: false; status: number; error: string; missing?: Array<{field: string; media_id: string}>}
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

  const {input: current} = await readRawAboutInputWithMeta(db);
  const previousMediaIds = collectAboutMediaIds(current);

  const tokenCheck = await validateExpectedUpdatedAt(effectiveExpected, {requireToken: true});
  if (!tokenCheck.ok) {
    await recordStructuredAuditLog(db, administrator, 'about.update', 'settings', ABOUT_CONTENT_KEY, {
      summary: 'Rejected About Us update (missing or invalid concurrency token)',
      operation: 'update',
      entity: ABOUT_CONTENT_KEY,
      sections: ['about'],
      previous_media_ids: previousMediaIds,
      result: 'validation_error',
      failure_reason: tokenCheck.error,
    });
    return tokenCheck;
  }

  const nextInput = normalizeAboutInput(patch, current);

  // Basic required text validations
  if (!nextInput.intro.heading.trim()) {
    return {ok: false, status: 400, error: 'Main About Us headline is required.'};
  }
  if (!nextInput.intro.company_intro.trim()) {
    return {ok: false, status: 400, error: 'Company introduction text is required.'};
  }
  if (nextInput.founder.enabled && !nextInput.founder.name.trim()) {
    return {ok: false, status: 400, error: 'Founder name is required when the Founder section is visible.'};
  }

  // Validate referenced media IDs exist in Media Library
  const checks: Array<{field: string; media_id: string}> = [];
  if (nextInput.team.photo.media_id) {
    checks.push({field: 'Team photo', media_id: nextInput.team.photo.media_id});
  }
  if (nextInput.founder.photo.media_id) {
    checks.push({field: 'Founder photo', media_id: nextInput.founder.photo.media_id});
  }
  if (nextInput.seo.og_image_id) {
    checks.push({field: 'SEO Open Graph image', media_id: nextInput.seo.og_image_id});
  }

  if (checks.length > 0) {
    const validIds = new Set(
      await validateMediaIds(
        db,
        checks.map((c) => c.media_id),
      ),
    );
    const missing = checks.filter((c) => !validIds.has(c.media_id));
    if (missing.length > 0) {
      return {
        ok: false,
        status: 400,
        error: `Selected media asset no longer exists: ${missing.map((m) => m.field).join(', ')}.`,
        missing,
      };
    }
  }

  const newMediaIds = collectAboutMediaIds(nextInput);
  const saveRes = await upsertSettingOptimistic(
    db,
    ABOUT_CONTENT_KEY,
    JSON.stringify(nextInput),
    tokenCheck.token,
    {requireToken: true},
  );

  if (!saveRes.ok) {
    await recordStructuredAuditLog(db, administrator, 'about.update', 'settings', ABOUT_CONTENT_KEY, {
      summary: 'About Us update conflicted with another session',
      operation: 'update',
      entity: ABOUT_CONTENT_KEY,
      sections: ['about'],
      previous_media_ids: previousMediaIds,
      new_media_ids: newMediaIds,
      result: saveRes.status === 409 ? 'conflict' : 'failed',
      failure_reason: saveRes.error,
    });
    return saveRes;
  }

  await recordStructuredAuditLog(db, administrator, 'about.update', 'settings', ABOUT_CONTENT_KEY, {
    summary: 'Updated About Us page content, Team, Founder, and SEO settings',
    operation: 'update',
    entity: ABOUT_CONTENT_KEY,
    sections: ['about'],
    previous_media_ids: previousMediaIds,
    new_media_ids: newMediaIds,
    result: 'success',
  });

  const about = await getAboutContent(db);
  return {ok: true, about};
}
