import type {
  HomepageContent,
  HomepageContentInput,
  HomepageFeaturedVideoSettings,
  HomepageImageSlot,
  HomepageImageSlotInput,
  ImageObjectPosition,
} from '../../worker/types.ts';
import {SERVICES_CATALOG} from './services.ts';

export const IMAGE_POSITION_OPTIONS: Array<{value: ImageObjectPosition; label: string}> = [
  {value: 'center', label: 'Center'},
  {value: 'top', label: 'Top'},
  {value: 'center 20%', label: 'Upper (20%)'},
  {value: 'center 28%', label: 'Upper-Mid (28%)'},
  {value: 'bottom', label: 'Bottom'},
  {value: 'left', label: 'Left'},
  {value: 'right', label: 'Right'},
];

export interface DefaultImageFallback {
  key: string;
  url: string;
  alt_text: string;
  position: ImageObjectPosition;
}

export const DEFAULT_HOMEPAGE_IMAGE_FALLBACKS = {
  intro_primary: {
    key: 'intro-primary',
    url: '/assets/aistudio/Vibrant_Traditional_Indian_Dance_Ensemble_9b2f4a3e.png',
    alt_text: 'Traditional Indian dance ensemble performing in vibrant ceremonial attire',
    position: 'center 28%' as ImageObjectPosition,
  },
  intro_background: {
    key: 'intro-background',
    url: '/assets/services/video-production-and-content-creation.jpg',
    alt_text: 'White Horse Productions live stage lighting and broadcast production setup',
    position: 'center' as ImageObjectPosition,
  },
  vision_collage: [
    {
      key: 'vision-0',
      url: '/assets/brochure/akamai_summit.jpg',
      alt_text: 'Panoramic blue and gold architectural summit stage produced by White Horse Productions',
      position: 'center' as ImageObjectPosition,
    },
    {
      key: 'vision-1',
      url: '/assets/services/artist-management.jpg',
      alt_text: 'Live cultural fusion performance curated by White Horse Productions',
      position: 'center 20%' as ImageObjectPosition,
    },
    {
      key: 'vision-2',
      url: '/assets/miheeka/miheeka-stage.jpg',
      alt_text: 'Twilight luxury architectural pavilion with warm floral and gold draping',
      position: 'center' as ImageObjectPosition,
    },
  ] as DefaultImageFallback[],
  why_us_collage: [
    {
      key: 'why-us-0',
      url: '/assets/brochure/concert_light_array.jpg',
      alt_text: 'Large-scale concert stage production with golden architectural lighting',
      position: 'center' as ImageObjectPosition,
    },
    {
      key: 'why-us-1',
      url: '/assets/services/pyrotechnics-and-special-effects.jpg',
      alt_text: 'Live concert pyrotechnics and celebratory stage execution',
      position: 'center' as ImageObjectPosition,
    },
    {
      key: 'why-us-2',
      url: '/assets/aistudio/Victory_Fiesta_Stage_Celebration_8176b0ba.png',
      alt_text: 'Victory Fiesta corporate celebration stage with LED backdrop and lighting',
      position: 'center' as ImageObjectPosition,
    },
  ] as DefaultImageFallback[],
};

export function getCollageFallback(
  section: 'vision' | 'why_us',
  slot: {default_key?: string} | null | undefined,
  index: number,
): DefaultImageFallback | undefined {
  const list =
    section === 'vision'
      ? DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.vision_collage
      : DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.why_us_collage;
  if (slot?.default_key) {
    const matched = list.find((item) => item.key === slot.default_key);
    if (matched) return matched;
  }
  return list[index];
}

function makeEmptySlot(fallback?: DefaultImageFallback): HomepageImageSlotInput {
  return {
    media_id: null,
    alt_text: fallback?.alt_text ?? '',
    position: fallback?.position ?? 'center',
    removed: false,
    ...(fallback?.key ? {default_key: fallback.key} : {}),
  };
}

function hydrateDefaultSlot(fallback?: DefaultImageFallback): HomepageImageSlot {
  return {
    media_id: null,
    alt_text: fallback?.alt_text ?? '',
    position: fallback?.position ?? 'center',
    removed: false,
    ...(fallback?.key ? {default_key: fallback.key} : {}),
    media: null,
    url: fallback?.url ?? null,
    is_default: Boolean(fallback?.url),
  };
}

export const DEFAULT_FEATURED_VIDEO_SETTINGS: HomepageFeaturedVideoSettings = {
  enabled: false,
  video_url: '',
  youtube_id: null,
  embed_url: null,
  media_type: 'video',
  heading: 'Our Work in Motion',
  description: '',
  thumbnail_media_id: null,
  thumbnail_url: null,
  thumbnail_alt: '',
  thumbnail_media: null,
  show_play_button: true,
};

export const DEFAULT_HOMEPAGE_INPUT: HomepageContentInput = {
  hero: {
    headline_line_1: 'Your Vision.',
    headline_line_2: 'Our Execution.',
    description:
      'End-to-end event management and stage production for government, corporate and institutional clients.',
    primary_cta_label: 'Discuss Your Event',
    primary_cta_href: '/contact',
    secondary_cta_label: 'Explore Our Services',
    secondary_cta_href: '/services',
  },
  intro: {
    eyebrow: 'CONNECT. ENGAGE. EVOLVE.',
    heading: 'About Us',
    description:
      'White Horse Productions is a Bengaluru-based event management company creating exceptional experiences through creativity, precision and thoughtful execution.',
    supporting_text:
      'From corporate gatherings and grand celebrations to large-scale productions, we bring ideas to life with attention to every detail.',
    motto: 'Crafting Beyond Imagination. Perfecting Every Detail.',
    cta_label: '',
    cta_href: '',
    primary_image: makeEmptySlot(DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.intro_primary),
    background_image: makeEmptySlot(DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.intro_background),
  },
  vision: {
    heading: 'Our Vision',
    description:
      'To create experiences that connect, engage, and evolve. We blend innovation with flawless execution to turn ideas into impact. Our vision is to make every event a story that inspires and endures.',
    supporting_text: '',
    collage: DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.vision_collage.map((fb) => makeEmptySlot(fb)),
  },
  why_us: {
    heading: 'Why Us?',
    description:
      "At White Horse Productions, we blend creativity, experience, and elegance to craft unforgettable experiences. Our team brings a refined sense of luxury, precision in execution, and a passion for perfection to every event. We don't just manage events. We curate moments that leave a lasting impression.",
    strengths: [
      {
        id: 'proven-expertise',
        number: '01',
        title: 'Proven Expertise',
        description: 'Years of experience in delivering premium, high-impact events.',
      },
      {
        id: 'creative-excellence',
        number: '02',
        title: 'Creative Excellence',
        description: 'Innovative concepts crafted to inspire and engage.',
      },
      {
        id: 'luxury-precision',
        number: '03',
        title: 'Luxury & Precision',
        description: 'Impeccable attention to detail for a seamless, world-class experience.',
      },
    ],
    collage: DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.why_us_collage.map((fb) => makeEmptySlot(fb)),
  },
  services: {
    enabled: false,
    eyebrow: 'WHAT WE DO',
    heading: 'Our Services',
    description:
      'End-to-end production, design, technical execution, and hospitality tailored to institutional, corporate, and live events.',
    items: SERVICES_CATALOG.slice(0, 6).map((srv) => ({
      slug: srv.slug,
      enabled: true,
      description_override: '',
      image: {
        media_id: null,
        alt_text: srv.imageAlt,
        position: 'center',
        removed: false,
      },
    })),
  },
  featured_works: {
    enabled: true,
    eyebrow: 'SELECTED WORKS',
    heading: 'Featured Works',
    description:
      'Recent corporate gatherings, institutional summits, and large-scale productions delivered by our team.',
    view_all_label: 'Explore All Works',
    post_ids: [],
  },
};

export const DEFAULT_HOMEPAGE_CONTENT: HomepageContent = {
  hero: {...DEFAULT_HOMEPAGE_INPUT.hero},
  hero_media: [],
  featured_video: {...DEFAULT_FEATURED_VIDEO_SETTINGS},
  intro: {
    ...DEFAULT_HOMEPAGE_INPUT.intro,
    primary_image: hydrateDefaultSlot(DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.intro_primary),
    background_image: hydrateDefaultSlot(DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.intro_background),
  },
  vision: {
    ...DEFAULT_HOMEPAGE_INPUT.vision,
    collage: DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.vision_collage.map((fb) => hydrateDefaultSlot(fb)),
  },
  why_us: {
    ...DEFAULT_HOMEPAGE_INPUT.why_us,
    strengths: DEFAULT_HOMEPAGE_INPUT.why_us.strengths.map((s) => ({...s})),
    collage: DEFAULT_HOMEPAGE_IMAGE_FALLBACKS.why_us_collage.map((fb) => hydrateDefaultSlot(fb)),
  },
  services: {
    ...DEFAULT_HOMEPAGE_INPUT.services,
    items: DEFAULT_HOMEPAGE_INPUT.services.items.map((item) => {
      const srv = SERVICES_CATALOG.find((s) => s.slug === item.slug)!;
      return {
        slug: item.slug,
        enabled: item.enabled,
        description_override: item.description_override,
        title: srv.title,
        short_title: srv.shortTitle,
        default_description: srv.summary,
        resolved_description: item.description_override || srv.summary,
        image: hydrateDefaultSlot({
          key: `service-${srv.slug}`,
          url: srv.image,
          alt_text: srv.imageAlt,
          position: 'center',
        }),
      };
    }),
  },
  featured_works: {
    ...DEFAULT_HOMEPAGE_INPUT.featured_works,
    posts: [],
  },
};
