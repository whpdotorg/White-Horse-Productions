import type {
  AboutPageContent,
  AboutPageInput,
  AdminSessionInfo,
  AuditLogRecord,
  BlogSettings,
  CategoryRecord,
  DashboardStats,
  EmbeddedMediaItem,
  HomepageFeaturedVideoInput,
  HomepageFeaturedVideoSettings,
  MediaRecord,
  PortfolioMetric,
  PortfolioProjectRecord,
  PostGalleryInputItem,
  PostRecord,
  PostStatus,
  TipTapDoc,
} from '../../worker/types.ts';

let memoryBearerToken: string | null = null;

export function setMemoryAdminToken(token: string | null): void {
  memoryBearerToken = token;
}

export function clearMemoryAdminToken(): void {
  memoryBearerToken = null;
}

export class AdminApiError extends Error {
  status: number;
  details?: Record<string, unknown>;

  constructor(message: string, status: number, details?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (memoryBearerToken) {
    headers.set('Authorization', `Bearer ${memoryBearerToken}`);
  }
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
  });

  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = {};
    }
  }

  if (!res.ok) {
    const msg =
      typeof parsed.error === 'string' && parsed.error
        ? parsed.error
        : `Request failed with status ${res.status}`;
    throw new AdminApiError(msg, res.status, parsed);
  }

  return parsed as T;
}

export interface UpsertPostPayload {
  title: string;
  slug?: string;
  excerpt?: string;
  content_json: TipTapDoc;
  featured_image_id: string | null;
  gallery_ids: string[];
  gallery_items?: PostGalleryInputItem[];
  embedded_media?: EmbeddedMediaItem[];
  category_ids: string[];
  status: PostStatus;
  author: string;
  seo_title: string;
  seo_description: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image_id: string | null;
  allow_indexing: boolean;
  is_featured?: boolean;
  event_start_date: string | null;
  event_end_date: string | null;
}

export interface UpsertPortfolioPayload {
  title: string;
  slug?: string;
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
  gallery_ids: string[];
  embedded_media?: EmbeddedMediaItem[];
  video_label: string;
  video_duration: string;
  video_poster_id: string | null;
  status: PostStatus;
  is_featured: boolean;
  sort_order: number;
  seo_title: string;
  seo_description: string;
}

export const adminApi = {
  getSession() {
    return adminFetch<{session: AdminSessionInfo; error?: string}>('/api/admin/auth/session');
  },

  async setupAdmin(email: string, password: string) {
    const res = await adminFetch<{token: string; session: AdminSessionInfo}>(
      '/api/admin/auth/setup',
      {
        method: 'POST',
        body: JSON.stringify({email, password}),
      },
    );
    memoryBearerToken = res.token;
    return res;
  },

  async loginAdmin(email: string, password: string) {
    const res = await adminFetch<{token: string; session: AdminSessionInfo}>(
      '/api/admin/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({email, password}),
      },
    );
    memoryBearerToken = res.token;
    return res;
  },

  getDashboardStats() {
    return adminFetch<{stats: DashboardStats}>('/api/admin/dashboard/stats');
  },

  listPosts(params: {
    status?: string;
    categoryId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.categoryId) qs.set('categoryId', params.categoryId);
    if (params.search) qs.set('search', params.search);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return adminFetch<{
      posts: PostRecord[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/api/admin/posts?${qs.toString()}`);
  },

  getPost(id: string) {
    return adminFetch<{post: PostRecord}>(`/api/admin/posts/${encodeURIComponent(id)}`);
  },

  checkSlug(slug: string, excludeId?: string) {
    const qs = new URLSearchParams({slug});
    if (excludeId) qs.set('excludeId', excludeId);
    return adminFetch<{available: boolean; normalizedSlug: string}>(
      `/api/admin/posts/check-slug?${qs.toString()}`,
    );
  },

  createPost(payload: UpsertPostPayload) {
    return adminFetch<{post: PostRecord}>('/api/admin/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updatePost(id: string, payload: Partial<UpsertPostPayload>) {
    return adminFetch<{post: PostRecord}>(`/api/admin/posts/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  publishPost(id: string) {
    return adminFetch<{post: PostRecord}>(`/api/admin/posts/${encodeURIComponent(id)}/publish`, {
      method: 'POST',
    });
  },

  unpublishPost(id: string) {
    return adminFetch<{post: PostRecord}>(
      `/api/admin/posts/${encodeURIComponent(id)}/unpublish`,
      {method: 'POST'},
    );
  },

  archivePost(id: string) {
    return adminFetch<{post: PostRecord}>(`/api/admin/posts/${encodeURIComponent(id)}/archive`, {
      method: 'POST',
    });
  },

  createPreviewToken(id: string) {
    return adminFetch<{
      token: string;
      expiresAt: string;
      previewUrl: string;
      relativePreviewUrl: string;
    }>(`/api/admin/posts/${encodeURIComponent(id)}/preview-token`, {method: 'POST'});
  },

  deletePost(id: string) {
    return adminFetch<{deleted: boolean}>(`/api/admin/posts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  listCategories() {
    return adminFetch<{categories: CategoryRecord[]}>('/api/admin/categories');
  },

  createCategory(input: {name: string; slug?: string; description?: string}) {
    return adminFetch<{category: CategoryRecord}>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateCategory(id: string, input: {name?: string; slug?: string; description?: string}) {
    return adminFetch<{category: CategoryRecord}>(
      `/api/admin/categories/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(input),
      },
    );
  },

  deleteCategory(id: string, reassignTo?: string) {
    const qs = reassignTo ? `?reassignTo=${encodeURIComponent(reassignTo)}` : '';
    return adminFetch<{deleted: boolean}>(
      `/api/admin/categories/${encodeURIComponent(id)}${qs}`,
      {method: 'DELETE'},
    );
  },

  listMedia(params: {search?: string; page?: number; limit?: number} = {}) {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return adminFetch<{media: MediaRecord[]; total: number; page: number; limit: number}>(
      `/api/admin/media?${qs.toString()}`,
    );
  },

  uploadMedia(file: File, meta?: {alt_text?: string; caption?: string}) {
    const fd = new FormData();
    fd.append('file', file);
    if (meta?.alt_text) fd.append('alt_text', meta.alt_text);
    if (meta?.caption) fd.append('caption', meta.caption);
    return adminFetch<{media: MediaRecord}>('/api/admin/media/upload', {
      method: 'POST',
      body: fd,
    });
  },

  updateMedia(id: string, input: {alt_text?: string; caption?: string}) {
    return adminFetch<{media: MediaRecord}>(`/api/admin/media/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  deleteMedia(id: string) {
    return adminFetch<{deleted: boolean}>(`/api/admin/media/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  getHeroMedia() {
    return adminFetch<{media: MediaRecord[]}>('/api/admin/hero-media');
  },

  updateHeroMedia(mediaIds: string[]) {
    return adminFetch<{media: MediaRecord[]}>('/api/admin/hero-media', {
      method: 'PUT',
      body: JSON.stringify({media_ids: mediaIds}),
    });
  },

  getFeaturedVideo() {
    return adminFetch<{video: HomepageFeaturedVideoSettings}>('/api/admin/featured-video');
  },

  updateFeaturedVideo(payload: HomepageFeaturedVideoInput) {
    return adminFetch<{video: HomepageFeaturedVideoSettings}>('/api/admin/featured-video', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  getAboutPage() {
    return adminFetch<{about: AboutPageContent}>('/api/admin/about');
  },

  updateAboutPage(payload: Partial<AboutPageInput>) {
    return adminFetch<{about: AboutPageContent}>('/api/admin/about', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  getSettings() {
    return adminFetch<{settings: BlogSettings}>('/api/admin/settings');
  },

  updateSettings(settings: Partial<BlogSettings>) {
    return adminFetch<{settings: BlogSettings}>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  },

  listAuditLogs(limit = 100) {
    return adminFetch<{logs: AuditLogRecord[]}>(`/api/admin/audit-logs?limit=${limit}`);
  },

  listPortfolio(params: {status?: string; category?: string; search?: string} = {}) {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.category) qs.set('category', params.category);
    if (params.search) qs.set('search', params.search);
    return adminFetch<{projects: PortfolioProjectRecord[]}>(
      `/api/admin/portfolio?${qs.toString()}`,
    );
  },

  getPortfolioProject(id: string) {
    return adminFetch<{project: PortfolioProjectRecord}>(
      `/api/admin/portfolio/${encodeURIComponent(id)}`,
    );
  },

  checkPortfolioSlug(slug: string, excludeId?: string) {
    const qs = new URLSearchParams({slug});
    if (excludeId) qs.set('excludeId', excludeId);
    return adminFetch<{available: boolean; normalizedSlug: string}>(
      `/api/admin/portfolio/check-slug?${qs.toString()}`,
    );
  },

  createPortfolioProject(payload: UpsertPortfolioPayload) {
    return adminFetch<{project: PortfolioProjectRecord}>('/api/admin/portfolio', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updatePortfolioProject(id: string, payload: Partial<UpsertPortfolioPayload>) {
    return adminFetch<{project: PortfolioProjectRecord}>(
      `/api/admin/portfolio/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
    );
  },

  createPortfolioPreviewToken(id: string) {
    return adminFetch<{
      token: string;
      expiresAt: string;
      previewUrl: string;
      relativePreviewUrl: string;
    }>(`/api/admin/portfolio/${encodeURIComponent(id)}/preview-token`, {
      method: 'POST',
    });
  },

  deletePortfolioProject(id: string) {
    return adminFetch<{deleted: boolean}>(
      `/api/admin/portfolio/${encodeURIComponent(id)}`,
      {method: 'DELETE'},
    );
  },
};
