-- זמן שהילד נמצא בתוך כל פעילות בקורס (סרטון, התנסות, משחק, מבחן) — לדוח ההורה.
-- שורה לכל כניסה לפעילות; הדוח סוכם לפי שיעור ושלב. רק זמן שהדף גלוי והפעילות לא בהשהיה (חנות).
CREATE TABLE IF NOT EXISTS public.course_time (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  child_id    uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  course_id   text NOT NULL,
  lesson_id   text NOT NULL,
  stage       int  NOT NULL CHECK (stage BETWEEN 1 AND 5),
  seconds     int  NOT NULL CHECK (seconds BETWEEN 1 AND 3600),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS course_time_child_idx ON public.course_time (child_id, course_id);

ALTER TABLE public.course_time ENABLE ROW LEVEL SECURITY;

CREATE POLICY "parent_select_course_time"
  ON public.course_time FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.children c
    WHERE c.id = course_time.child_id AND c.parent_id = auth.uid()
  ));
