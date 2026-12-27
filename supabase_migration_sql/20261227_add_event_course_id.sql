ALTER TABLE public.events
    ADD COLUMN IF NOT EXISTS course_id uuid;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fk_events_course_id_courses'
          AND conrelid = 'public.events'::regclass
    ) THEN
        ALTER TABLE public.events
            ADD CONSTRAINT fk_events_course_id_courses
            FOREIGN KEY (course_id)
            REFERENCES public.courses (id)
            ON DELETE CASCADE;
    END IF;
END
$$;
