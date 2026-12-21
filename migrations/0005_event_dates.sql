-- Additive backward-compatible migration: add date-only event date fields to posts
-- Stores ISO calendar dates (YYYY-MM-DD) without time or timezone.
-- Existing rows remain NULL (no invented dates).

ALTER TABLE posts ADD COLUMN event_start_date TEXT;
ALTER TABLE posts ADD COLUMN event_end_date TEXT;

CREATE INDEX IF NOT EXISTS idx_posts_event_start_date
  ON posts(status, event_start_date DESC);
