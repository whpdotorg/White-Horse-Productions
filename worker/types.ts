export type PostStatus = 'draft' | 'published' | 'archived';

export interface TipTapMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface TipTapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TipTapNode[];
  marks?: TipTapMark[];
  text?: string;
}

export interface TipTapDoc {
  type: 'doc';
  content: TipTapNode[];
}

export interface MediaRecord {
  id: string;
  filename: string;
  storage_key: string;
  url: string;
  mime_type: string;
  file_size: number;
  width: number | null;
  height: number | null;
  alt_text: string;
  caption: string;
  created_at: string;
}

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  created_at: string;
  post_count?: number;
}

export interface PostGalleryItem {
  mediaId: string;
  url: string;
  alt_text: string;
  caption: string;
  width: number | null;
  height: number | null;
}

export interface PostGalleryInputItem {
  mediaId: string;
  alt_text?: string;
  caption?: string;
}

export interface FeaturedWorksSlideInput {
  mediaId: string;
  title?: string;
  caption?: string;
  enabled?: boolean;
}

export interface FeaturedWorksSlideItem {
  mediaId: string;
  url: string;
  alt_text: string;
  title: string;
  caption: string;
  enabled: boolean;
  width: number | null;
  height: number | null;
}

export type EmbeddedMediaProvider = 'instagram' | 'youtube';
export type EmbeddedMediaType = 'post' | 'reel' | 'carousel' | 'video' | 'short';
export type EmbeddedMediaPlacement = 'top' | 'inline' | 'bottom';

export interface EmbeddedMediaItem {
  id: string;
  provider: EmbeddedMediaProvider;
  media_type: EmbeddedMediaType;
  url: string;
  embed_url: string;
  external_id: string;
  caption: string;
  placement: EmbeddedMediaPlacement;
  sort_order: number;
}

export interface PostRecord {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content_json: TipTapDoc;
  featured_image_id: string | null;
  featured_image: MediaRecord | null;
  gallery_ids: string[];
  gallery: PostGalleryItem[];
  embedded_media: EmbeddedMediaItem[];
  status: PostStatus;
  author: string;
  categories: CategoryRecord[];
  seo_title: string;
  seo_description: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image_id: string | null;
  og_image: MediaRecord | null;
  allow_indexing: boolean;
  is_featured: boolean;
  event_start_date: string | null;
  event_end_date: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BlogSettings {
  blog_title: string;
  blog_description: string;
  posts_per_page: number;
  default_author: string;
  updated_at?: string | null;
}

export type ImageObjectPosition =
  | 'center'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'center 20%'
  | 'center 28%';

export interface HomepageImageSlotInput {
  media_id: string | null;
  alt_text: string;
  position: ImageObjectPosition;
  removed?: boolean;
  default_key?: string;
}

export interface HomepageImageSlot extends HomepageImageSlotInput {
  media: MediaRecord | null;
  url: string | null;
  is_default: boolean;
  missing_media?: boolean;
}

export interface HomepageFeaturedVideoSettings {
  enabled: boolean;
  video_url: string;
  youtube_id: string | null;
  embed_url: string | null;
  media_type: 'video' | 'short';
  heading: string;
  description: string;
  thumbnail_media_id: string | null;
  thumbnail_url: string | null;
  thumbnail_alt: string;
  thumbnail_media: MediaRecord | null;
  show_play_button: boolean;
  updated_at?: string | null;
}

export interface HomepageFeaturedVideoInput {
  enabled?: boolean;
  video_url?: string;
  heading?: string;
  description?: string;
  thumbnail_media_id?: string | null;
  thumbnail_alt?: string;
  show_play_button?: boolean;
  expected_updated_at?: string | null;
}

export interface HomepageHeroContent {
  headline_line_1: string;
  headline_line_2: string;
  description: string;
  primary_cta_label: string;
  primary_cta_href: string;
  secondary_cta_label: string;
  secondary_cta_href: string;
}

export interface HomepageIntroInput {
  eyebrow: string;
  heading: string;
  description: string;
  supporting_text: string;
  motto: string;
  cta_label: string;
  cta_href: string;
  primary_image: HomepageImageSlotInput;
  background_image: HomepageImageSlotInput;
}

export interface HomepageIntroContent extends Omit<HomepageIntroInput, 'primary_image' | 'background_image'> {
  primary_image: HomepageImageSlot;
  background_image: HomepageImageSlot;
}

export interface HomepageVisionInput {
  heading: string;
  description: string;
  supporting_text: string;
  collage: HomepageImageSlotInput[];
}

export interface HomepageVisionContent extends Omit<HomepageVisionInput, 'collage'> {
  collage: HomepageImageSlot[];
}

export interface HomepageStrengthItem {
  id: string;
  number: string;
  title: string;
  description: string;
}

export interface HomepageWhyUsInput {
  heading: string;
  description: string;
  strengths: HomepageStrengthItem[];
  collage: HomepageImageSlotInput[];
}

export interface HomepageWhyUsContent extends Omit<HomepageWhyUsInput, 'collage'> {
  collage: HomepageImageSlot[];
}

export interface HomepageServiceItemInput {
  slug: string;
  enabled: boolean;
  description_override: string;
  image: HomepageImageSlotInput;
}

export interface HomepageServiceItem extends Omit<HomepageServiceItemInput, 'image'> {
  title: string;
  short_title: string;
  default_description: string;
  resolved_description: string;
  image: HomepageImageSlot;
}

export interface HomepageServicesInput {
  enabled: boolean;
  eyebrow: string;
  heading: string;
  description: string;
  items: HomepageServiceItemInput[];
}

export interface HomepageServicesContent extends Omit<HomepageServicesInput, 'items'> {
  items: HomepageServiceItem[];
}

export interface HomepageFeaturedWorksInput {
  enabled: boolean;
  eyebrow: string;
  heading: string;
  description: string;
  view_all_label: string;
  post_ids: string[];
}

export interface HomepageFeaturedWorksContent extends HomepageFeaturedWorksInput {
  posts: PostRecord[];
}

export interface HomepageContentInput {
  hero: HomepageHeroContent;
  intro: HomepageIntroInput;
  vision: HomepageVisionInput;
  why_us: HomepageWhyUsInput;
  services: HomepageServicesInput;
  featured_works: HomepageFeaturedWorksInput;
}

export interface HomepageContent {
  hero: HomepageHeroContent;
  hero_media: MediaRecord[];
  hero_media_updated_at?: string | null;
  featured_video: HomepageFeaturedVideoSettings;
  intro: HomepageIntroContent;
  vision: HomepageVisionContent;
  why_us: HomepageWhyUsContent;
  services: HomepageServicesContent;
  featured_works: HomepageFeaturedWorksContent;
  updated_at?: string | null;
}

export interface HomepageAtomicSavePayload {
  homepage?: Partial<HomepageContentInput>;
  expected_updated_at?: string | null;
  hero_media_ids?: string[];
  expected_hero_media_updated_at?: string | null;
  featured_video?: Omit<HomepageFeaturedVideoInput, 'expected_updated_at'>;
  expected_featured_video_updated_at?: string | null;
}

export interface MediaReferencePost {
  id: string;
  title: string;
  fields: Array<'featured' | 'og' | 'gallery'>;
}

export interface MediaReferenceService {
  id: string;
  title: string;
  fields: Array<'main' | 'gallery'>;
}

export interface MediaReferencesReport {
  media_id: string;
  filename: string;
  homepage: string[];
  about?: string[];
  hero_media: {referenced: boolean; positions: number[]};
  featured_video: boolean;
  featured_works: {referenced: boolean; slides: Array<{position: number; title: string}>};
  posts: MediaReferencePost[];
  services: MediaReferenceService[];
  service_categories: Array<{id: string; name: string}>;
  services_page_settings: boolean;
  total_references: number;
}

export interface AboutWhyUsItem {
  id: string;
  title: string;
  description: string;
}

export interface AboutIntroContent {
  heading: string;
  company_intro: string;
  highlighted_statement: string;
  vision_heading: string;
  vision_description: string;
  why_us_heading: string;
  why_us_items: AboutWhyUsItem[];
}

export interface AboutMediaSlotInput {
  media_id: string | null;
  alt_text: string;
}

export interface AboutMediaSlot extends AboutMediaSlotInput {
  media: MediaRecord | null;
  url: string | null;
  missing_media?: boolean;
}

export interface AboutTeamContentInput {
  enabled: boolean;
  heading: string;
  description: string;
  photo: AboutMediaSlotInput;
}

export interface AboutTeamContent extends Omit<AboutTeamContentInput, 'photo'> {
  photo: AboutMediaSlot;
}

export interface AboutFounderContentInput {
  enabled: boolean;
  heading: string;
  name: string;
  designation: string;
  biography_json: TipTapDoc;
  photo: AboutMediaSlotInput;
}

export interface AboutFounderContent extends Omit<AboutFounderContentInput, 'photo'> {
  photo: AboutMediaSlot;
}

export interface AboutSeoContentInput {
  seo_title: string;
  seo_description: string;
  canonical_url: string;
  og_image_id: string | null;
}

export interface AboutSeoContent extends AboutSeoContentInput {
  og_image: MediaRecord | null;
  missing_og_image?: boolean;
}

export interface AboutContentInput {
  intro: AboutIntroContent;
  team: AboutTeamContentInput;
  founder: AboutFounderContentInput;
  seo: AboutSeoContentInput;
}

export interface AboutContent {
  intro: AboutIntroContent;
  team: AboutTeamContent;
  founder: AboutFounderContent;
  seo: AboutSeoContent;
  updated_at?: string | null;
}

export type ServiceStatus = 'draft' | 'published';
export type ServicesCategoryDisplayMode = 'grouped' | 'flat';

export interface ServiceCategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  cover_image_id: string | null;
  cover_image: MediaRecord | null;
  cover_image_alt: string;
  enabled: boolean;
  sort_order: number;
  service_count?: number;
  published_service_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ServiceCategoryInput {
  name?: string;
  slug?: string;
  description?: string;
  cover_image_id?: string | null;
  cover_image_alt?: string;
  enabled?: boolean;
  sort_order?: number;
  expected_updated_at?: string | null;
}

export interface ServiceGalleryItem {
  mediaId: string;
  url: string;
  alt_text: string;
  caption: string;
  width: number | null;
  height: number | null;
}

export interface ServiceGalleryInputItem {
  mediaId: string;
  alt_text?: string;
  caption?: string;
}

export interface ServiceRecord {
  id: string;
  category_id: string | null;
  category: ServiceCategoryRecord | null;
  title: string;
  short_title: string;
  slug: string;
  short_description: string;
  content_json: TipTapDoc;
  main_image_id: string | null;
  main_image: MediaRecord | null;
  main_image_alt: string;
  gallery: ServiceGalleryItem[];
  embedded_media: EmbeddedMediaItem[];
  deliverables: string[];
  ideal_for: string[];
  status: ServiceStatus;
  sort_order: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ServiceInput {
  category_id?: string | null;
  title?: string;
  short_title?: string;
  slug?: string;
  short_description?: string;
  content_json?: TipTapDoc;
  main_image_id?: string | null;
  main_image_alt?: string;
  gallery_items?: ServiceGalleryInputItem[];
  embedded_media?: EmbeddedMediaItem[];
  deliverables?: string[];
  ideal_for?: string[];
  status?: ServiceStatus;
  sort_order?: number;
  expected_updated_at?: string | null;
}

export interface ServicesPageSettings {
  eyebrow: string;
  heading: string;
  description: string;
  hero_image_id: string | null;
  hero_image: MediaRecord | null;
  hero_image_alt: string;
  category_display_mode: ServicesCategoryDisplayMode;
  show_category_covers: boolean;
  services_section_heading: string;
  services_section_description: string;
  closing_heading: string;
  closing_cta_label: string;
  closing_cta_href: string;
  updated_at?: string | null;
}

export interface ServicesPageSettingsInput {
  eyebrow?: string;
  heading?: string;
  description?: string;
  hero_image_id?: string | null;
  hero_image_alt?: string;
  category_display_mode?: ServicesCategoryDisplayMode;
  show_category_covers?: boolean;
  services_section_heading?: string;
  services_section_description?: string;
  closing_heading?: string;
  closing_cta_label?: string;
  closing_cta_href?: string;
  expected_updated_at?: string | null;
}

export interface PublicServicesPayload {
  settings: ServicesPageSettings;
  categories: ServiceCategoryRecord[];
  services: ServiceRecord[];
}

export interface AuditLogRecord {
  id: string;
  administrator: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: string;
  created_at: string;
}

export interface AdminSessionInfo {
  authenticated: boolean;
  mode: 'cloudflare-access' | 'local-session';
  needsSetup?: boolean;
  administrator: string | null;
  email: string | null;
}

export interface DashboardStats {
  totalArticles: number;
  publishedArticles: number;
  draftArticles: number;
  archivedArticles: number;
  totalCategories: number;
  totalMedia: number;
  recentlyEdited: PostRecord[];
  recentlyPublished: PostRecord[];
}

/* Runtime-agnostic Cloudflare D1 / R2 / Assets interfaces so client + server + worker share 100% identical types */

export interface CmsD1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta?: Record<string, unknown>;
}

export interface CmsD1PreparedStatement {
  bind(...values: unknown[]): CmsD1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<CmsD1Result<T>>;
  run(): Promise<CmsD1Result>;
}

export interface CmsD1Database {
  prepare(query: string): CmsD1PreparedStatement;
  batch<T = Record<string, unknown>>(statements: CmsD1PreparedStatement[]): Promise<CmsD1Result<T>[]>;
  exec?(query: string): Promise<unknown>;
}

export interface CmsR2ObjectBody {
  key: string;
  size: number;
  etag?: string;
  httpMetadata?: {
    contentType?: string;
    cacheControl?: string;
  };
  arrayBuffer(): Promise<ArrayBuffer>;
  body: ReadableStream<Uint8Array> | Uint8Array;
}

export interface CmsR2Bucket {
  get(key: string): Promise<CmsR2ObjectBody | null>;
  put(
    key: string,
    value: ArrayBuffer | Uint8Array | string,
    options?: {
      httpMetadata?: {
        contentType?: string;
        cacheControl?: string;
      };
      customMetadata?: Record<string, string>;
    },
  ): Promise<unknown>;
  delete(key: string | string[]): Promise<void>;
}

export interface CmsAssetsBinding {
  fetch(request: Request | string): Promise<Response>;
}

export interface CmsEnv {
  DB: CmsD1Database;
  MEDIA_BUCKET: CmsR2Bucket;
  ASSETS?: CmsAssetsBinding;
  SITE_URL?: string;
  ADMIN_URL?: string;
  MAX_UPLOAD_BYTES?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  ADMIN_ALLOWED_EMAILS?: string;
  ADMIN_PASSCODE?: string;
  ADMIN_SESSION_SECRET?: string;
}
