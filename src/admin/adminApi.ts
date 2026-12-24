import type {
  AboutContent,
  AboutContentInput,
  AdminSessionInfo,
  AuditLogRecord,
  BlogSettings,
  CategoryRecord,
  DashboardStats,
  EmbeddedMediaItem,
  FeaturedWorksSlideInput,
  FeaturedWorksSlideItem,
  HomepageAtomicSavePayload,
  HomepageContent,
  HomepageContentInput,
  HomepageFeaturedVideoInput,
  HomepageFeaturedVideoSettings,
  MediaRecord,
  MediaReferencesReport,
  PostGalleryInputItem,
  PostRecord,
  PostStatus,
  ServiceCategoryInput,
  ServiceCategoryRecord,
  ServiceInput,
  ServiceRecord,
  ServicesPageSettings,
  ServicesPageSettingsInput,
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
    cache: 'no-store',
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
  expected_updated_at?: string | null;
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
    return adminFetch<{
      media: MediaRecord[];
      total: number;
      page: number;
      limit: number;
      totalPages?: number;
      hasMore?: boolean;
    }>(`/api/admin/media?${qs.toString()}`);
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

  getMediaReferences(id: string) {
    return adminFetch<{references: MediaReferencesReport}>(
      `/api/admin/media/${encodeURIComponent(id)}/references`,
    );
  },

  deleteMedia(id: string) {
    return adminFetch<{deleted: boolean; removedReferences?: MediaReferencesReport}>(
      `/api/admin/media/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
      },
    );
  },

  getHeroMedia() {
    return adminFetch<{media: MediaRecord[]; updated_at?: string | null}>('/api/admin/hero-media');
  },

  updateHeroMedia(mediaIds: string[], expectedUpdatedAt?: string | null) {
    const body: Record<string, unknown> = {media_ids: mediaIds};
    if (expectedUpdatedAt !== undefined) body.expected_updated_at = expectedUpdatedAt;
    return adminFetch<{media: MediaRecord[]; updated_at?: string | null}>('/api/admin/hero-media', {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  getFeaturedWorks() {
    return adminFetch<{slides: FeaturedWorksSlideItem[]; updated_at?: string | null}>(
      '/api/admin/featured-works',
    );
  },

  updateFeaturedWorks(slides: FeaturedWorksSlideInput[], expectedUpdatedAt?: string | null) {
    const body: Record<string, unknown> = {slides};
    if (expectedUpdatedAt !== undefined) body.expected_updated_at = expectedUpdatedAt;
    return adminFetch<{slides: FeaturedWorksSlideItem[]; updated_at?: string | null}>(
      '/api/admin/featured-works',
      {
        method: 'PUT',
        body: JSON.stringify(body),
      },
    );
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

  getHomepage() {
    return adminFetch<{homepage: HomepageContent}>('/api/admin/homepage');
  },

  updateHomepage(payload: Partial<HomepageContentInput> & {expected_updated_at?: string | null}) {
    return adminFetch<{homepage: HomepageContent}>('/api/admin/homepage', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  saveHomepageBatch(payload: HomepageAtomicSavePayload) {
    return adminFetch<{homepage: HomepageContent; savedSections: string[]}>('/api/admin/homepage', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  /* ==================== ABOUT US CMS ==================== */
  getAbout() {
    return adminFetch<{about: AboutContent}>('/api/admin/about');
  },

  updateAbout(payload: Partial<AboutContentInput> & {expected_updated_at?: string | null}) {
    return adminFetch<{about: AboutContent}>('/api/admin/about', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  /* ==================== SERVICES CMS ==================== */
  getServicesSettings() {
    return adminFetch<{settings: ServicesPageSettings}>('/api/admin/services/settings');
  },

  updateServicesSettings(payload: ServicesPageSettingsInput) {
    return adminFetch<{settings: ServicesPageSettings}>('/api/admin/services/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  listServiceCategories() {
    return adminFetch<{categories: ServiceCategoryRecord[]}>('/api/admin/services/categories');
  },

  createServiceCategory(payload: ServiceCategoryInput) {
    return adminFetch<{category: ServiceCategoryRecord}>('/api/admin/services/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateServiceCategory(id: string, payload: ServiceCategoryInput) {
    return adminFetch<{category: ServiceCategoryRecord}>(
      `/api/admin/services/categories/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
    );
  },

  reorderServiceCategories(orderedIds: string[]) {
    return adminFetch<{categories: ServiceCategoryRecord[]}>(
      '/api/admin/services/categories/reorder',
      {
        method: 'PUT',
        body: JSON.stringify({ordered_ids: orderedIds}),
      },
    );
  },

  deleteServiceCategory(id: string, reassignTo?: string) {
    const qs = reassignTo ? `?reassignTo=${encodeURIComponent(reassignTo)}` : '';
    return adminFetch<{deleted: boolean}>(
      `/api/admin/services/categories/${encodeURIComponent(id)}${qs}`,
      {method: 'DELETE'},
    );
  },

  listServices(params: {categoryId?: string; status?: string; search?: string} = {}) {
    const qs = new URLSearchParams();
    if (params.categoryId) qs.set('categoryId', params.categoryId);
    if (params.status) qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return adminFetch<{services: ServiceRecord[]}>(`/api/admin/services${suffix}`);
  },

  getService(id: string) {
    return adminFetch<{service: ServiceRecord}>(`/api/admin/services/${encodeURIComponent(id)}`);
  },

  createService(payload: ServiceInput) {
    return adminFetch<{service: ServiceRecord}>('/api/admin/services', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateService(id: string, payload: ServiceInput) {
    return adminFetch<{service: ServiceRecord}>(`/api/admin/services/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  reorderServices(orderedIds: string[], categoryId: string | null) {
    return adminFetch<{services: ServiceRecord[]}>('/api/admin/services/reorder', {
      method: 'PUT',
      body: JSON.stringify({ordered_ids: orderedIds, category_id: categoryId}),
    });
  },

  deleteService(id: string) {
    return adminFetch<{deleted: boolean}>(`/api/admin/services/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  createServicePreviewToken(id: string) {
    return adminFetch<{
      token: string;
      expiresAt: string;
      previewUrl: string;
      relativePreviewUrl: string;
    }>(`/api/admin/services/${encodeURIComponent(id)}/preview-token`, {method: 'POST'});
  },

  getSettings() {
    return adminFetch<{settings: BlogSettings}>('/api/admin/settings');
  },

  updateSettings(settings: Partial<BlogSettings> & {expected_updated_at?: string | null}) {
    return adminFetch<{settings: BlogSettings}>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  },

  listAuditLogs(limit = 100) {
    return adminFetch<{logs: AuditLogRecord[]}>(`/api/admin/audit-logs?limit=${limit}`);
  },
};
