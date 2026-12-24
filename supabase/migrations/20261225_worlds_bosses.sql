-- ============================================================
-- העולמות של MATHPLATFORM: שלושה בוסים בכל מעבר, והתוצאה הכי טובה מול כל אחד
-- ============================================================
-- הרץ ב-Supabase SQL Editor. הקובץ הזה לבדו מספיק, בין אם 20261224_worlds.sql כבר הורץ ובין אם לא.
-- אפשר להריץ שוב בבטחה, וגם אם הקובץ הקודם יורץ אחריו שום דבר לא נשבר. לא מוחק שורות.
-- כל הכתיבה דרך record_duel, מהשרת בלבד (service role), אחרי בדיקה שהילד שייך להורה המחובר.
-- מטבעות לא כאן: הם עוברים בארנק הקיים (award_coins, ‏20261123_shop.sql).
-- ============================================================

-- שורה לכל תחנה ששיחקו בה. played = המעבר פתוח. stars = הכלל הישן (כמה רמות עברו), ולא נכתב יותר
CREATE TABLE IF NOT EXISTS public.topic_progress (
  child_id    uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  topic_id    text NOT NULL,
  stars       int  NOT NULL DEFAULT 0 CHECK (stars BETWEEN 0 AND 3),
  played      boolean NOT NULL DEFAULT true,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (child_id, topic_id)
);

-- שורה לכל שאלה בקרב. correct = נכון בניסיון הראשון, tries = באיזה ניסיון ענו נכון
CREATE TABLE IF NOT EXISTS public.topic_answers (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  child_id     uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  topic_id     text NOT NULL,
  question_id  text NOT NULL,
  game         text NOT NULL,
  correct      boolean NOT NULL,
  tries        int  NOT NULL CHECK (tries BETWEEN 1 AND 10),
  round_id     uuid NOT NULL,               -- הקרב. אותו קרב שנשלח שוב לא נרשם פעמיים
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (child_id, round_id, question_id)
);

-- השיא מול הבוס הקטן, הבינוני והגדול. 0 = עוד לא שיחקו מולו
ALTER TABLE public.topic_progress
  ADD COLUMN IF NOT EXISTS best_1 int NOT NULL DEFAULT 0 CHECK (best_1 BETWEEN 0 AND 3),
  ADD COLUMN IF NOT EXISTS best_2 int NOT NULL DEFAULT 0 CHECK (best_2 BETWEEN 0 AND 3),
  ADD COLUMN IF NOT EXISTS best_3 int NOT NULL DEFAULT 0 CHECK (best_3 BETWEEN 0 AND 3);
-- מול איזה בוס נענתה השאלה. ריק = לפני שהיו בוסים
ALTER TABLE public.topic_answers
  ADD COLUMN IF NOT EXISTS level int CHECK (level BETWEEN 1 AND 3);

-- כוכב לפי הכלל הישן = רמה שעברו עם 4 תשובות נכונות לפחות, כלומר 2 כוכבים לפי החדש. שיא לא יורד, ולכן אפשר להריץ שוב
UPDATE public.topic_progress SET
  best_1 = greatest(best_1, CASE WHEN stars >= 1 THEN 2 ELSE 0 END),
  best_2 = greatest(best_2, CASE WHEN stars >= 2 THEN 2 ELSE 0 END),
  best_3 = greatest(best_3, CASE WHEN stars >= 3 THEN 2 ELSE 0 END)
WHERE stars > 0;

CREATE INDEX IF NOT EXISTS topic_answers_topic_idx
  ON public.topic_answers (child_id, topic_id, created_at DESC);

-- ============================================================
-- RLS: הורה קורא רק את הילדים שלו, וכותב רק השרת
-- ============================================================
ALTER TABLE public.topic_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topic_answers  ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "parent_select_topic_progress" ON public.topic_progress;
CREATE POLICY "parent_select_topic_progress" ON public.topic_progress FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.children c WHERE c.id = topic_progress.child_id AND c.parent_id = auth.uid()));
DROP POLICY IF EXISTS "parent_select_topic_answers" ON public.topic_answers;
CREATE POLICY "parent_select_topic_answers" ON public.topic_answers FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.children c WHERE c.id = topic_answers.child_id AND c.parent_id = auth.uid()));

REVOKE ALL ON public.topic_progress, public.topic_answers FROM anon, authenticated;
GRANT SELECT ON public.topic_progress, public.topic_answers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.topic_progress, public.topic_answers TO service_role;

-- ============================================================
-- קרב שנגמר, או מעבר שנפתח בלי קרב (p_answers ריק): הכול נרשם יחד או לא נרשם בכלל.
-- p_level = הבוס, p_stars = הכוכבים בקרב הזה. השיא מול אותו בוס רק עולה.
-- מחזיר { fresh, best: [קטן, בינוני, גדול] }. fresh = קרב שנרשם עכשיו לראשונה (רק עליו משלמים מטבעות).
-- ============================================================
CREATE OR REPLACE FUNCTION public.record_duel(
  p_child uuid, p_topic text, p_round uuid, p_game text, p_level int, p_stars int, p_answers jsonb)
RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE r topic_progress; v_fresh boolean;
BEGIN
  -- נועל את השורה של התחנה: שתי בקשות של אותו קרב מחכות זו לזו
  INSERT INTO topic_progress AS t (child_id, topic_id) VALUES (p_child, p_topic)
    ON CONFLICT (child_id, topic_id) DO UPDATE SET played = true
    RETURNING t.* INTO r;
  v_fresh := jsonb_array_length(p_answers) > 0
    AND NOT EXISTS (SELECT 1 FROM topic_answers a WHERE a.child_id = p_child AND a.round_id = p_round);
  IF v_fresh THEN
    INSERT INTO topic_answers (child_id, topic_id, question_id, game, level, correct, tries, round_id)
      SELECT p_child, p_topic, x->>'id', p_game, p_level, (x->>'tries')::int = 1, (x->>'tries')::int, p_round
      FROM jsonb_array_elements(p_answers) x;
    UPDATE topic_progress AS t SET
      best_1 = CASE WHEN p_level = 1 THEN greatest(t.best_1, p_stars) ELSE t.best_1 END,
      best_2 = CASE WHEN p_level = 2 THEN greatest(t.best_2, p_stars) ELSE t.best_2 END,
      best_3 = CASE WHEN p_level = 3 THEN greatest(t.best_3, p_stars) ELSE t.best_3 END,
      updated_at = now()
    WHERE t.child_id = p_child AND t.topic_id = p_topic
    RETURNING t.* INTO r;
  END IF;
  RETURN jsonb_build_object('fresh', v_fresh, 'best', jsonb_build_array(r.best_1, r.best_2, r.best_3));
END $$;

REVOKE EXECUTE ON FUNCTION public.record_duel(uuid, text, uuid, text, int, int, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_duel(uuid, text, uuid, text, int, int, jsonb) TO service_role;
