-- Store editable profiles for the public Meet the Team section.
-- Run this once in the Supabase SQL Editor instead of applying the matching Alembic migration.
BEGIN;

CREATE TABLE IF NOT EXISTS public.team_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    role VARCHAR(150) NOT NULL,
    department VARCHAR(100) NOT NULL,
    details TEXT NOT NULL DEFAULT '',
    image_url VARCHAR(500),
    position INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW()
);

INSERT INTO public.team_members (name, role, department, details, position, is_active)
SELECT seed.name, seed.role, seed.department, seed.details, seed.position, TRUE
FROM (
    VALUES
        ('Dr. Akinwale Obi', 'Chief Executive Officer', 'Leadership', '15+ years in tech education. Former Google Africa engineer.', 0),
        ('Ngozi Adeleke', 'Head of Curriculum', 'Curriculum', 'Ex-Microsoft. Designed award-winning tech programmes across Africa.', 1),
        ('Tunde Fashola', 'Lead Instructor — Cybersecurity', 'Instruction', 'Certified CISSP. 10 years in enterprise security consulting.', 2),
        ('Amaka Okonkwo', 'Student Success Manager', 'Student Success', 'Passionate about helping students land their first tech role.', 3)
) AS seed(name, role, department, details, position)
WHERE NOT EXISTS (SELECT 1 FROM public.team_members);

COMMIT;
