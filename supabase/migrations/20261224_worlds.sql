-- ============================================================
-- העולמות של MATHPLATFORM (מתיקה): כוכבים, מעברים פתוחים ותשובות לכל תת־נושא
-- ============================================================
-- הרץ ב-Supabase SQL Editor. אפשר להריץ שוב בבטחה. לא מוחק ולא משנה נתונים קיימים.
-- כל הכתיבה דרך record_topic, מהשרת בלבד (service role), אחרי בדיקה שהילד שייך להורה המחובר.
-- מטבעות לא כאן: הם עוברים בארנק הקיים (award_coins, ‏20261123_shop.sql).
-- מחיקת ילד מוחקת גם את השורות שלו (ON DELETE CASCADE).
-- ============================================================

-- שורה לכל תחנה ששיחקו בה. played = המעבר פתוח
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

-- הרשאות במפורש, כדי לא להיות תלויים בברירת המחדל של הפרויקט לטבלה חדשה
REVOKE ALL ON public.topic_progress, public.topic_answers FROM anon, authenticated;
GRANT SELECT ON public.topic_progress, public.topic_answers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.topic_progress, public.topic_answers TO service_role;

-- ============================================================
-- קרב שנגמר, או מעבר שנפתח בלי קרב (p_answers ריק): הכול נרשם יחד או לא נרשם בכלל.
-- p_stars = הכוכבים שאיתם הקרב התחיל. כוכב נוסף רק כשהם שווים למה ששמור, ולכן רמה לא מדולגת וכוכב לא יורד.
-- מחזיר { fresh, stars }. fresh = קרב שנרשם עכשיו לראשונה (רק עליו משלמים מטבעות).
-- ============================================================
CREATE OR REPLACE FUNCTION public.record_topic(
  p_child uuid, p_topic text, p_round uuid, p_game text, p_stars int, p_passed boolean, p_answers jsonb)
RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_stars int;
BEGIN
  -- נועל את השורה של התחנה: שתי בקשות של אותו קרב מחכות זו לזו
  INSERT INTO topic_progress AS t (child_id, topic_id) VALUES (p_child, p_topic)
    ON CONFLICT (child_id, topic_id) DO UPDATE SET played = true
    RETURNING t.stars INTO v_stars;
  IF jsonb_array_length(p_answers) = 0
     OR EXISTS (SELECT 1 FROM topic_answers a WHERE a.child_id = p_child AND a.round_id = p_round) THEN
    RETURN jsonb_build_object('fresh', false, 'stars', v_stars);
  END IF;

  INSERT INTO topic_answers (child_id, topic_id, question_id, game, correct, tries, round_id)
    SELECT p_child, p_topic, x->>'id', p_game, (x->>'tries')::int = 1, (x->>'tries')::int, p_round
    FROM jsonb_array_elements(p_answers) x;

  IF p_passed AND p_stars = v_stars AND v_stars < 3 THEN v_stars := v_stars + 1; END IF;
  UPDATE topic_progress SET stars = v_stars, updated_at = now() WHERE child_id = p_child AND topic_id = p_topic;
  RETURN jsonb_build_object('fresh', true, 'stars', v_stars);
END $$;

REVOKE EXECUTE ON FUNCTION public.record_topic(uuid, text, uuid, text, int, boolean, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_topic(uuid, text, uuid, text, int, boolean, jsonb) TO service_role;
