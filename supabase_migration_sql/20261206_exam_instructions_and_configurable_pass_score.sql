-- Add pre-exam instructions and allow each exam to set its own pass percentage.
-- Run this once in the Supabase SQL Editor instead of applying the matching Alembic migration.
BEGIN;

ALTER TABLE public.exams
    ADD COLUMN IF NOT EXISTS instructions TEXT NOT NULL DEFAULT '';

ALTER TABLE public.exams
    DROP CONSTRAINT IF EXISTS ck_exams_pass_score;

ALTER TABLE public.exams
    DROP CONSTRAINT IF EXISTS ck_exams_pass_score_range;

ALTER TABLE public.exams
    ADD CONSTRAINT ck_exams_pass_score_range
    CHECK (pass_score BETWEEN 0 AND 100);

COMMIT;
