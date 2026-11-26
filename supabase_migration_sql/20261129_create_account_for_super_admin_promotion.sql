-- Create a new application account as a student.
-- Replace all four REPLACE_* values before running this script.
-- Then run 20261128_promote_existing_user_to_super_admin.sql with the same email.
-- The application authenticates against public.users, not Supabase Auth's auth.users.
-- Passwords are bcrypt-hashed with pgcrypto, compatible with the application backend.

BEGIN;

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

DO $create_application_account$
DECLARE
    target_email text := lower(trim('REPLACE_WITH_EMAIL'));
    target_password text := 'REPLACE_WITH_A_LONG_RANDOM_PASSWORD';
    target_first_name text := 'REPLACE_WITH_FIRST_NAME';
    target_last_name text := 'REPLACE_WITH_LAST_NAME';
    student_role_id integer;
    password_crypto_schema text;
    matching_users integer;
BEGIN
    IF target_email = '' OR target_email = 'replace_with_email'
       OR target_first_name = 'REPLACE_WITH_FIRST_NAME'
       OR target_last_name = 'REPLACE_WITH_LAST_NAME'
       OR target_password = 'REPLACE_WITH_A_LONG_RANDOM_PASSWORD' THEN
        RAISE EXCEPTION 'Replace all REPLACE_* values before running this script.';
    END IF;

    IF length(target_password) < 12 THEN
        RAISE EXCEPTION 'Use a password of at least 12 characters.';
    END IF;

    SELECT count(*)
    INTO matching_users
    FROM public.users
    WHERE lower(email) = target_email;

    IF matching_users > 0 THEN
        RAISE EXCEPTION 'An application account already exists for email %.', target_email;
    END IF;

    INSERT INTO public.roles (name, created_at)
    VALUES ('student', now()), ('super_admin', now())
    ON CONFLICT (name) DO NOTHING;

    SELECT id
    INTO student_role_id
    FROM public.roles
    WHERE name = 'student';

    SELECT namespace.nspname
    INTO password_crypto_schema
    FROM pg_extension AS extension
    JOIN pg_namespace AS namespace ON namespace.oid = extension.extnamespace
    WHERE extension.extname = 'pgcrypto';

    IF password_crypto_schema IS NULL THEN
        RAISE EXCEPTION 'pgcrypto is unavailable; enable the pgcrypto extension and retry.';
    END IF;

    EXECUTE format(
        'INSERT INTO public.users (
            id, email, password_hash, first_name, last_name, role_id,
            is_active, is_verified, created_at, updated_at
        )
        VALUES (
            gen_random_uuid(), $1, %I.crypt($2, %I.gen_salt(''bf'', 12)), $3, $4, $5,
            true, false, now(), now()
        )',
        password_crypto_schema,
        password_crypto_schema
    )
    USING target_email, target_password, target_first_name, target_last_name, student_role_id;
END;
$create_application_account$;

COMMIT;

SELECT users.email, roles.name AS role, users.is_active, users.is_verified
FROM public.users AS users
JOIN public.roles AS roles ON roles.id = users.role_id
WHERE lower(users.email) = lower(trim('REPLACE_WITH_EMAIL'));
