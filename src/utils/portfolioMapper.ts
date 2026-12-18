import type {PortfolioProjectRecord} from '../../worker/types.ts';
import type {PortfolioCategory, PortfolioProject} from '../types.ts';

const VALID_CATEGORIES = new Set<Exclude<PortfolioCategory, 'All'>>([
  'Corporate & MICE',
  'Brand Launches',
  'Concerts & Live Shows',
  'Cultural & Heritage',
]);

export function mapCmsProjectToView(record: PortfolioProjectRecord): PortfolioProject {
  const category = VALID_CATEGORIES.has(record.category as Exclude<PortfolioCategory, 'All'>)
    ? (record.category as Exclude<PortfolioCategory, 'All'>)
    : 'Corporate & MICE';

  const primaryUrl =
    record.featured_image?.url ||
    record.gallery[0]?.url ||
    '/assets/brochure/akamai_summit.jpg';

  const galleryUrls =
    record.gallery.length > 0 ? record.gallery.map((g) => g.url) : [primaryUrl];

  return {
    id: record.slug || record.id,
    slug: record.slug,
    title: record.title,
    category,
    location: record.location || 'Bengaluru, India',
    date: record.event_date || 'Completed Production',
    guests: record.guests || 'Institutional Scale',
    image: primaryUrl,
    featured: record.is_featured,
    summary: record.summary,
    challenge: record.challenge,
    execution: record.execution,
    servicesExecuted: record.services_executed,
    metrics: record.metrics,
    technicalSpecs: record.technical_specs,
    clientName: record.client_name || 'Private / Institutional Client',
    gallery: galleryUrls,
    videoHighlight:
      record.video_label && record.video_duration
        ? {
            label: record.video_label,
            duration: record.video_duration,
            poster: record.video_poster?.url || primaryUrl,
          }
        : undefined,
  };
}
