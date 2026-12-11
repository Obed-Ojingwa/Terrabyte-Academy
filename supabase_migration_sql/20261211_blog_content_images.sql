-- Store up to four additional images with each blog article.
ALTER TABLE public.blog_posts
    ADD COLUMN IF NOT EXISTS content_images JSONB NOT NULL DEFAULT '[]'::jsonb;
