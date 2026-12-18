-- White Horse Productions CMS Initial D1 Schema Migration
-- Safe and idempotent: never drops or overwrites existing application data.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  storage_key TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  width INTEGER,
  height INTEGER,
  alt_text TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT NOT NULL DEFAULT '',
  content_json TEXT NOT NULL,
  featured_image_id TEXT REFERENCES media(id) ON DELETE SET NULL,
  gallery_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  author TEXT NOT NULL DEFAULT 'White Horse Productions',
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  canonical_url TEXT NOT NULL DEFAULT '',
  og_title TEXT NOT NULL DEFAULT '',
  og_description TEXT NOT NULL DEFAULT '',
  og_image_id TEXT REFERENCES media(id) ON DELETE SET NULL,
  allow_indexing INTEGER NOT NULL DEFAULT 1 CHECK (allow_indexing IN (0, 1)),
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS post_categories (
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  PRIMARY KEY (post_id, category_id)
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  administrator TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS preview_tokens (
  token_hash TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_by TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- Indexes for high-performance public & admin queries
CREATE INDEX IF NOT EXISTS idx_posts_status_published_at ON posts(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_slug ON posts(slug);
CREATE INDEX IF NOT EXISTS idx_posts_updated_at ON posts(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);
CREATE INDEX IF NOT EXISTS idx_post_categories_category ON post_categories(category_id, post_id);
CREATE INDEX IF NOT EXISTS idx_media_created_at ON media(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_media_storage_key ON media(storage_key);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_preview_tokens_post ON preview_tokens(post_id);

-- Initial Categories (Idempotent)
INSERT OR IGNORE INTO categories (id, name, slug, description, created_at) VALUES
  ('cat-corporate-events', 'Corporate Events', 'corporate-events', 'Executive summits, annual galas, dealer meets, and corporate milestones.', '2026-12-18T00:00:00.000Z'),
  ('cat-government-events', 'Government Events', 'government-events', 'Ministerial conclaves, tourism summits, and civic showcases.', '2026-12-18T00:00:00.000Z'),
  ('cat-conferences', 'Conferences', 'conferences', 'Multi-track industry conferences, trade forums, and leadership conclaves.', '2026-12-18T00:00:00.000Z'),
  ('cat-weddings', 'Weddings', 'weddings', 'Bespoke destination weddings, heritage celebrations, and luxury hospitality.', '2026-12-18T00:00:00.000Z'),
  ('cat-brand-activations', 'Brand Activations', 'brand-activations', 'Product unveils, experiential pop-ups, and interactive exhibition pavilions.', '2026-12-18T00:00:00.000Z'),
  ('cat-entertainment', 'Entertainment', 'entertainment', 'Live concerts, festival stage production, and celebrity artist management.', '2026-12-18T00:00:00.000Z'),
  ('cat-event-production', 'Event Production', 'event-production', 'Stage architecture, LED engineering, lighting design, and ground logistics.', '2026-12-18T00:00:00.000Z'),
  ('cat-general', 'General', 'general', 'Studio dispatches, industry perspectives, and White Horse Productions updates.', '2026-12-18T00:00:00.000Z');

-- Initial Non-Sensitive Settings (Idempotent)
INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES
  ('blog_title', 'White Horse Productions Journal', '2026-12-18T00:00:00.000Z'),
  ('blog_description', 'Production stories, stage architecture insights, and event management dispatches from White Horse Productions.', '2026-12-18T00:00:00.000Z'),
  ('posts_per_page', '9', '2026-12-18T00:00:00.000Z'),
  ('default_author', 'White Horse Productions', '2026-12-18T00:00:00.000Z');
