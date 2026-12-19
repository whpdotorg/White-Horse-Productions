import type {AboutPageContent, AboutPageInput} from '../../worker/types.ts';

export const DEFAULT_ABOUT_INTRO_IMAGE_URL = '/assets/brochure/credai_conclave.jpg';
export const DEFAULT_ABOUT_FOUNDER_IMAGE_URL =
  '/assets/aistudio/Screenshot_2026-12-19_at_4.38.59_PM_be1a1c0e.png';

export const DEFAULT_ABOUT_INPUT: AboutPageInput = {
  intro_eyebrow: 'ABOUT WHITE HORSE PRODUCTIONS · BENGALURU',
  intro_heading: 'Creating Experiences. Delivering Excellence.',
  intro_description:
    'White Horse Productions is an event management and production company based in Bengaluru, Karnataka.\n\nWe bring ideas to life through thoughtful planning, creative direction and precise execution. From corporate gatherings and institutional conferences to large-scale productions, we work closely with our clients to create events that leave a lasting impression.',
  intro_image_id: null,
  motto_eyebrow: 'WHAT WE BELIEVE',
  motto_heading: 'Crafting Beyond Imagination. Perfecting Every Detail.',
  motto_description:
    'We believe every event deserves more than execution. It deserves imagination, attention to detail and a team that takes ownership from the first conversation to the final moment.\n\nOur approach is simple: think creatively, plan meticulously and deliver with precision.',
  founder_eyebrow: 'THE PERSON BEHIND THE VISION',
  founder_heading: 'Founded with a Passion for Production.',
  founder_name: 'Akshay',
  founder_role: 'Founder, White Horse Productions',
  founder_bio:
    'Akshay leads White Horse Productions with a clear focus on creating well-planned, memorable events built on creative direction and disciplined execution.\n\nWith an eye for detail and a hands-on approach to every production, he works closely with clients and the team to bring ideas to life—from the first conversation through the final moment.',
  founder_image_id: null,
  team_eyebrow: 'THE PEOPLE BEHIND EVERY PRODUCTION',
  team_heading: 'One Team. Every Detail.',
  team_description:
    'Every successful event is the result of people working together with a shared purpose. Our team brings together creative thinkers, planners, production professionals and on-ground coordinators who turn ideas into well-executed experiences.\n\nFrom the first planning meeting to the final event wrap-up, every person plays an important role.',
  team_image_id: null,
  closing_heading: 'Built on Ideas. Driven by People. Defined by Execution.',
  closing_description:
    'Whether it is a corporate gathering, institutional conference or large-scale production, we bring the people, planning and production expertise together to make it happen.',
  closing_cta_label: "Let's Create Something Together",
  closing_cta_href: '/contact',
};

export const DEFAULT_ABOUT_CONTENT: AboutPageContent = {
  ...DEFAULT_ABOUT_INPUT,
  intro_image: null,
  founder_image: null,
  team_image: null,
};
