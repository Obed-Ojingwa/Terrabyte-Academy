-- Add optional cover artwork for public event posts.
ALTER TABLE public.events
    ADD COLUMN IF NOT EXISTS image_url VARCHAR(500);
