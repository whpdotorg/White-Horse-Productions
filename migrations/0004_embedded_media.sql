-- Additive migration: add embedded_media_json column to posts and portfolio_projects
-- Stores validated JSON arrays of Instagram and YouTube embed items (original URLs, type, caption, placement, sort_order)

ALTER TABLE posts ADD COLUMN embedded_media_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE portfolio_projects ADD COLUMN embedded_media_json TEXT NOT NULL DEFAULT '[]';
