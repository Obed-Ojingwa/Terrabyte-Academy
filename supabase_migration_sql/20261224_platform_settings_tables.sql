-- Create the platform settings tables used by the admin/superadmin settings pages.
--
-- These tables are defined in backend/app/models/settings.py but were never created in
-- production, so these features failed with `relation "platform_settings" does not exist`:
--   * Homepage background image          (platform_settings)
--   * "Why Terrabyte Academy" collage    (platform_settings)
--   * Platform settings / activity log   (platform_settings, activity_logs)
--   * Certificate templates              (certificate_templates)
--
-- Safe to run more than once: every statement uses IF NOT EXISTS.
BEGIN;

CREATE TABLE IF NOT EXISTS public.platform_settings (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key         VARCHAR(100) NOT NULL UNIQUE,
    value       TEXT NOT NULL,
    description VARCHAR(255),
    updated_by  UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at  TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at  TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS public.certificate_templates (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                 VARCHAR(100) NOT NULL UNIQUE,
    title                VARCHAR(255) NOT NULL,
    subtitle             TEXT,
    body                 TEXT,
    issuer_left          VARCHAR(255),
    issuer_right         VARCHAR(255),
    company_name         VARCHAR(255),
    company_registration VARCHAR(255),
    logo_url             VARCHAR(500),
    created_by           UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at           TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at           TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID REFERENCES public.users(id) ON DELETE SET NULL,
    action        VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100),
    resource_id   VARCHAR(255),
    description   TEXT,
    created_at    TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE INDEX IF NOT EXISTS ix_activity_logs_user_id    ON public.activity_logs (user_id);
CREATE INDEX IF NOT EXISTS ix_activity_logs_action     ON public.activity_logs (action);
CREATE INDEX IF NOT EXISTS ix_activity_logs_created_at ON public.activity_logs (created_at DESC);

-- Match 20261209_enable_rls_public_tables.sql: deny Supabase anon/authenticated roles by default.
-- The backend connects as the table owner, so it is unaffected.
ALTER TABLE public.platform_settings     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificate_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs         ENABLE ROW LEVEL SECURITY;

COMMIT;

-- Confirm the tables now exist.
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('platform_settings', 'certificate_templates', 'activity_logs')
ORDER BY tablename;
