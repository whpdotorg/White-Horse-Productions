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

export interface PortfolioMetric {
  label: string;
  value: string;
}

export interface PortfolioProjectRecord {
  id: string;
  title: string;
  slug: string;
  category: string;
  client_name: string;
  location: string;
  event_date: string;
  guests: string;
  summary: string;
  challenge: string;
  execution: string;
  services_executed: string[];
  metrics: PortfolioMetric[];
  technical_specs: string[];
  featured_image_id: string | null;
  featured_image: MediaRecord | null;
  gallery_ids: string[];
  gallery: PostGalleryItem[];
  embedded_media: EmbeddedMediaItem[];
  video_label: string;
  video_duration: string;
  video_poster_id: string | null;
  video_poster: MediaRecord | null;
  status: PostStatus;
  is_featured: boolean;
  sort_order: number;
  seo_title: string;
  seo_description: string;
  created_at: string;
  updated_at: string;
}

export interface BlogSettings {
  blog_title: string;
  blog_description: string;
  posts_per_page: number;
  default_author: string;
}

export interface HomepageFeaturedVideoSettings {
  enabled: boolean;
  video_url: string;
  youtube_id: string | null;
  embed_url: string | null;
  media_type: 'video' | 'short';
  heading: string;
  description: string;
}

export interface HomepageFeaturedVideoInput {
  enabled?: boolean;
  video_url?: string;
  heading?: string;
  description?: string;
}

export interface AboutPageInput {
  intro_eyebrow: string;
  intro_heading: string;
  intro_description: string;
  intro_image_id: string | null;
  motto_eyebrow: string;
  motto_heading: string;
  motto_description: string;
  founder_eyebrow: string;
  founder_heading: string;
  founder_name: string;
  founder_role: string;
  founder_bio: string;
  founder_image_id: string | null;
  team_eyebrow: string;
  team_heading: string;
  team_description: string;
  team_image_id: string | null;
  closing_heading: string;
  closing_description: string;
  closing_cta_label: string;
  closing_cta_href: string;
}

export interface AboutPageContent extends AboutPageInput {
  intro_image: MediaRecord | null;
  founder_image: MediaRecord | null;
  team_image: MediaRecord | null;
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
  totalProjects: number;
  publishedProjects: number;
  featuredProjects: number;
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
