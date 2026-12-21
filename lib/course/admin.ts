// שרת בלבד — אל תייבא מקומפוננטות לקוח.
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { getCourse, courseIdFromAccessKey, type Course } from "./content"
import { PRACTICE_STAGE, TEST_STAGE, windowAccuracy, type CourseState } from "./progress"
import { buildReport, type AnswerRow, type ProgressRow, type TimeRow } from "./report"
import { cleanMap } from "./mapSave"

/** Supabase עם service role — לכתיבה לטבלאות הקורס (עוקף RLS). שרת בלבד. */
export function adminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false } }
  )
}

/** המשתמש המחובר (הורה) או null */
export async function currentUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

/** אילו קורסים נקנו (parent_access: 'course:<id>') */
/** עד שיש תשלום: כל מי שנרשם מקבל את הקורס (שורה אחת = ילד אחד). null = רק בתשלום. */
export const FREE_COURSE: string | null = process.env.COURSE_REQUIRE_ENTITLEMENT === 'true' ? null : 'kidodo-g1'

export async function purchasedCourses(parentId: string): Promise<string[]> {
  const { data, error } = await adminClient()
    .from('parent_access')
    .select('access_key, expires_at')
    .eq('parent_id', parentId)
    .like('access_key', 'course:%')
  if (error) throw new Error('Failed to check course access', { cause: error })
  if (FREE_COURSE && data.length === 0) return [FREE_COURSE]
  const now = Date.now()
  return (data ?? [])
    .filter(r => !r.expires_at || new Date(r.expires_at).getTime() > now)
    .map(r => courseIdFromAccessKey(r.access_key))
    .filter((id): id is string => !!id)
}

export type Enrollment = {
  child_id: string
  course_id: string
  avatar: string | null
  children: { name: string } | null
}

export async function enrollments(parentId: string): Promise<Enrollment[]> {
  const { data } = await adminClient()
    .from('course_enrollments')
    .select('child_id, course_id, avatar, children(name)')
    .eq('parent_id', parentId)
    .order('created_at')
  return (data ?? []) as unknown as Enrollment[]
}

/**
 * בדיקה לכל API של הקורס: מחובר, הקורס נקנה, והילד רשום אליו אצל ההורה הזה.
 * מחזיר את הקורס או null.
 */
export async function authorizeChild(childId: string, courseId: string) {
  const course = getCourse(courseId)
  if (!course || !childId) return null
  // שתי הבדיקות במקביל (חוסך נסיעה לשרת); ההורה חייב להיות זה שרשם את הילד
  const [user, { data }] = await Promise.all([
    currentUser(),
    adminClient()
      .from('course_enrollments')
      .select('parent_id')
      .eq('child_id', childId)
      .eq('course_id', courseId)
      .maybeSingle(),
  ])
  if (!user || data?.parent_id !== user.id) return null
  return (await purchasedCourses(user.id)).includes(courseId) ? { user, course } : null
}

/** תשובות משחק התרגול לשיעור, החדשה ראשונה */
export async function practiceAnswers(childId: string, courseId: string, lessonId: string, limit: number) {
  const { data } = await adminClient()
    .from('course_answers')
    .select('correct')
    .eq('child_id', childId).eq('course_id', courseId).eq('lesson_id', lessonId)
    .eq('stage', PRACTICE_STAGE)
    .order('created_at', { ascending: false })
    .limit(limit)
  return (data ?? []).map(r => r.correct as boolean)
}

export async function loadCourseState(childId: string, courseId: string, course: Course): Promise<CourseState> {
  const db = adminClient()
  const win = course.mastery.practice.window
  const [{ data: prog }, { data: mast }, { data: ans }, { data: ans2 }, { data: touch }] = await Promise.all([
    db.from('course_progress').select('lesson_id, stage, completed_at, score')
      .eq('child_id', childId).eq('course_id', courseId),
    db.from('course_mastery').select('lesson_id')
      .eq('child_id', childId).eq('course_id', courseId),
    db.from('course_answers').select('lesson_id, correct')
      .eq('child_id', childId).eq('course_id', courseId).eq('stage', PRACTICE_STAGE)
      .order('created_at', { ascending: false }).limit(win * course.lessons.length),
    db.from('course_answers').select('lesson_id, correct')
      .eq('child_id', childId).eq('course_id', courseId).eq('stage', 2)
      .order('created_at', { ascending: false }).limit(win * course.lessons.length),
    // מתי נגעו בכל שיעור לאחרונה (לחימום): התשובה האחרונה בכל שיעור
    db.from('course_answers').select('lesson_id, created_at')
      .eq('child_id', childId).eq('course_id', courseId)
      .order('created_at', { ascending: false }).limit(3000),
  ])

  const state: CourseState = { done: {}, mastered: (mast ?? []).map(m => m.lesson_id), accuracy: {}, testScore: {} }
  for (const p of prog ?? []) {
    if (p.completed_at) (state.done[p.lesson_id] ??= []).push(p.stage)
    if (p.stage === TEST_STAGE && p.score != null) state.testScore[p.lesson_id] = p.score
  }
  const byLesson: Record<string, boolean[]> = {}
  for (const a of ans ?? []) (byLesson[a.lesson_id] ??= []).push(a.correct)
  for (const [id, list] of Object.entries(byLesson)) state.accuracy[id] = windowAccuracy(list, win)
  const by2: Record<string, boolean[]> = {}
  for (const a of ans2 ?? []) (by2[a.lesson_id] ??= []).push(a.correct)
  state.stageAccuracy = {}
  for (const l of course.lessons) state.stageAccuracy[l.id] = { 2: windowAccuracy(by2[l.id] ?? [], win), 3: state.accuracy[l.id] ?? null }
  state.lastAt = {}
  for (const a of touch ?? []) if (!state.lastAt[a.lesson_id]) state.lastAt[a.lesson_id] = a.created_at
  for (const p of prog ?? []) if (p.completed_at && !(state.lastAt[p.lesson_id] >= p.completed_at)) state.lastAt[p.lesson_id] = p.completed_at
  return state
}

/** עוגייה עם הילד שנכנס בכניסת ילד (שם + קוד משפחה) */
export const CHILD_COOKIE = 'kidodo_child'

/**
 * ילד של ההורה הזה בקורס שנקנה: מחזיר את הרישום שלו, ואם עוד לא רשום — רושם אותו.
 * רכישה אחת פותחת את הקורס לכל ילדי ההורה, וכל ילד עם התקדמות ומטבעות משלו.
 * null אם הילד לא של ההורה או שהקורס לא נקנה.
 */
export async function ensureEnrollment(parentId: string, childId: string, courseId: string): Promise<Enrollment | null> {
  const course = getCourse(courseId)
  if (!course || !childId) return null
  const db = adminClient()
  const [purchased, { data: child }] = await Promise.all([
    purchasedCourses(parentId),
    db.from('children').select('id, name').eq('id', childId).eq('parent_id', parentId).maybeSingle(),
  ])
  if (!child || !purchased.includes(courseId)) return null

  const sel = 'child_id, course_id, avatar, children(name)'
  const { data: found } = await db.from('course_enrollments').select(sel)
    .eq('child_id', childId).eq('course_id', courseId).maybeSingle()
  if (found) return found as unknown as Enrollment

  const { error } = await db.from('course_enrollments')
    .insert({ parent_id: parentId, child_id: childId, course_id: courseId, avatar: course.avatars[0].id })
  if (error && error.code !== '23505') return null
  return { child_id: childId, course_id: courseId, avatar: course.avatars[0].id, children: { name: child.name } }
}

/** דוח הורה: התקדמות + כל התשובות (עד 5,000 אחרונות) */
export async function loadParentReport(childId: string, courseId: string, course: Course) {
  const db = adminClient()
  const [state, { data: ans }, { data: prog }, { data: tm }, map] = await Promise.all([
    loadCourseState(childId, courseId, course),
    db.from('course_answers').select('lesson_id, stage, correct, created_at')
      .eq('child_id', childId).eq('course_id', courseId)
      .order('created_at', { ascending: false }).limit(5000),
    db.from('course_progress').select('lesson_id, updated_at')
      .eq('child_id', childId).eq('course_id', courseId),
    // זמן בתוך פעילויות (מיגרציה 20261209); טבלה שלא קיימת = בלי זמנים
    db.from('course_time').select('lesson_id, stage, seconds')
      .eq('child_id', childId).eq('course_id', courseId).limit(20000),
    loadMapSave(childId, courseId),
  ])
  return buildReport(course, state, (ans ?? []) as AnswerRow[], (prog ?? []) as ProgressRow[], (tm ?? []) as TimeRow[], cleanMap(map))
}

/** המפה של הילד בקורס (עמוד הילד). null אם אין עדיין, או שהעמודה לא קיימת (מיגרציה 20261207 לא הורצה). */
export async function loadMapSave(childId: string, courseId: string): Promise<unknown> {
  try {
    const { data, error } = await adminClient()
      .from('course_enrollments')
      .select('map')
      .eq('child_id', childId)
      .eq('course_id', courseId)
      .maybeSingle()
    if (error) return null
    return (data as { map?: unknown } | null)?.map ?? null
  } catch { return null }
}
