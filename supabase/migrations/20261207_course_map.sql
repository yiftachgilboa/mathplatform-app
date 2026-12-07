-- המפה של עמוד הילד (צעדים, עולם לכל תחנה, הפעילות האחרונה) — לכל ילד בכל קורס, כדי שתישמר בין מכשירים.
ALTER TABLE public.course_enrollments ADD COLUMN IF NOT EXISTS map jsonb;
