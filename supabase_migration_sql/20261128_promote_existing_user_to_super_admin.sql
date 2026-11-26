-- Promote one existing application account to super admin.
-- Replace REPLACE_WITH_EMAIL with the account's registered email before running.
-- This updates public.users; the application does not authenticate through auth.users.

BEGIN;

DO $promote_super_admin$
DECLARE
    target_email text := lower(trim('REPLACE_WITH_EMAIL'));
    target_user_id uuid;
    super_admin_role_id integer;
    matching_users integer;
BEGIN
    IF target_email = '' OR target_email = 'replace_with_email' THEN
        RAISE EXCEPTION 'Replace REPLACE_WITH_EMAIL with the registered account email.';
    END IF;

    SELECT id
    INTO super_admin_role_id
    FROM public.roles
    WHERE name = 'super_admin';

    IF super_admin_role_id IS NULL THEN
        RAISE EXCEPTION 'The super_admin role does not exist. Ensure application roles are seeded first.';
    END IF;

    SELECT count(*)
    INTO matching_users
    FROM public.users
    WHERE lower(email) = target_email;

    IF matching_users = 0 THEN
        RAISE EXCEPTION 'No registered account found for email %.', target_email;
    ELSIF matching_users > 1 THEN
        RAISE EXCEPTION 'Multiple accounts match email %; resolve the duplicate before promotion.', target_email;
    END IF;

    SELECT id
    INTO target_user_id
    FROM public.users
    WHERE lower(email) = target_email;

    UPDATE public.users
    SET role_id = super_admin_role_id
    WHERE id = target_user_id;
END;
$promote_super_admin$;

COMMIT;

SELECT users.email, roles.name AS role, users.is_active, users.is_verified
FROM public.users AS users
JOIN public.roles AS roles ON roles.id = users.role_id
WHERE lower(users.email) = lower(trim('REPLACE_WITH_EMAIL'));
