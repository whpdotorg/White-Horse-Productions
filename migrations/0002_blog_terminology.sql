-- Safe additive terminology update: preserves existing custom titles and migration history.
UPDATE settings
SET value = 'White Horse Productions Blog', updated_at = '2026-12-18T00:00:00.000Z'
WHERE key = 'blog_title' AND value = 'White Horse Productions Journal';
