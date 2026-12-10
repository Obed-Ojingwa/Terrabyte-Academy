-- Enable row-level security on every existing table in the public schema.
-- With RLS enabled and no policies, Supabase anon/authenticated roles are denied
-- access by default. The table owner and service_role retain their usual bypass.
BEGIN;

DO $$
DECLARE
    table_record RECORD;
BEGIN
    FOR table_record IN
        SELECT schemaname, tablename
        FROM pg_tables
        WHERE schemaname = 'public'
    LOOP
        EXECUTE format(
            'ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY',
            table_record.schemaname,
            table_record.tablename
        );
    END LOOP;
END
$$;

COMMIT;

-- Confirm RLS status for all public tables.
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
