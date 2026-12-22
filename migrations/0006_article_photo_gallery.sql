-- Additive backward-compatible migration: promote each existing featured_image_id
-- into a single-image article gallery when gallery_json is empty.
-- Preserves all existing Media Library rows and article data without duplication.

UPDATE posts
SET gallery_json = json_array(featured_image_id)
WHERE featured_image_id IS NOT NULL
  AND TRIM(featured_image_id) != ''
  AND (
    gallery_json IS NULL
    OR TRIM(gallery_json) = ''
    OR TRIM(gallery_json) = '[]'
  );
