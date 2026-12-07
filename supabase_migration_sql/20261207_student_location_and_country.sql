-- Add profile location fields for registered students.
-- Run this once in the Supabase SQL Editor instead of applying the matching Alembic migration.
BEGIN;

ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS location VARCHAR(150),
    ADD COLUMN IF NOT EXISTS country VARCHAR(100);

COMMIT;
