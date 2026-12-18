-- Additive CMS upgrade: Portfolio projects management & featured blog article support
-- Safe and idempotent in execution via D1 migrations tracking: preserves all existing tables and rows.

ALTER TABLE posts ADD COLUMN is_featured INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1));

CREATE TABLE IF NOT EXISTS portfolio_projects (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  client_name TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  event_date TEXT NOT NULL DEFAULT '',
  guests TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  challenge TEXT NOT NULL DEFAULT '',
  execution TEXT NOT NULL DEFAULT '',
  services_executed_json TEXT NOT NULL DEFAULT '[]',
  metrics_json TEXT NOT NULL DEFAULT '[]',
  technical_specs_json TEXT NOT NULL DEFAULT '[]',
  featured_image_id TEXT REFERENCES media(id) ON DELETE SET NULL,
  gallery_json TEXT NOT NULL DEFAULT '[]',
  video_label TEXT NOT NULL DEFAULT '',
  video_duration TEXT NOT NULL DEFAULT '',
  video_poster_id TEXT REFERENCES media(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  is_featured INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_posts_featured
  ON posts(status, is_featured DESC, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_portfolio_status_featured
  ON portfolio_projects(status, is_featured DESC, sort_order ASC, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_portfolio_slug
  ON portfolio_projects(slug);
