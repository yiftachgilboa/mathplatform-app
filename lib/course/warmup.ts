// חימום (13.12.2026, יפתח): בכניסה הראשונה של כל יום, לפני השיעור, אבן מכל שיעור שכבר נלמד — שיעורים שעברו את המבחן,
// וגם שיעורים קודמים שהילד קפץ עליהם. עד 6 אבנים, קודם מה שהכי הרבה זמן לא נגעו בו. ״ויתור״ = עד מחר.
// המשחק: practices/warmup.html (התרגילים מ-public/practices/kidodo-exercises.js, אותם של מבחני הפנדלים).
import { fill, type Course, type Lesson } from './content'
import { currentLessonIndex, type CourseState } from './progress'
import type { MapSave } from './path'

/** השלב של החימום בפעילות במפה (לא שלב של שיעור) */
export const WARM = 9
/** המזהה של לוח החימום (במקום שיעור) */
export const WARM_ID = 'warmup'
export const WARM_MAX = 6

/** האבן החרוטה של החימום: להבה (אושרה, 13.12.2026) */
export const WARM_ICON = 'M12 7c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 1.6 1.1 2.6 2.3 3 0-3 .2-5.5.2-8z'

/** המפתח של התרגילים לשיעור, מעמוד המבחן שלו (penalty.html = מדרגות, penalty-<key>.html) */
export function exerciseKey(lesson: Lesson): string | null {
  const p = lesson.stages.test?.page ?? ''
  const m = p.match(/penalty-(\w+)\.html/)
  return m ? m[1] : /penalty\.html/.test(p) ? 'stairs' : null
}

/** היום, בשעון של המכשיר (YYYY-MM-DD) */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * האבנים של החימום, בסדר השיעורים (השיעור הראשון = היסוד של המגדל).
 * force (כפתור ״חימום״, לבדיקה): אם אין עדיין שיעור שנלמד — השיעורים עד הנוכחי, ואם גם זה ריק — ארבעת הראשונים.
 */
export function warmupLessons(course: Course, state: CourseState, map: MapSave | null, force = false): Lesson[] {
  const cur = currentLessonIndex(course, state)
  const ok = (l: Lesson) => exerciseKey(l) != null
  let list = course.lessons.filter((l, i) => ok(l) && (state.mastered.includes(l.id) || i < cur))
  if (!list.length && force) {
    list = course.lessons.slice(0, cur + 1).filter(ok)
    if (list.length < 2) list = course.lessons.filter(ok).slice(0, 4)
  }
  const touched = (l: Lesson) => Math.max(Date.parse(state.lastAt?.[l.id] ?? '') || 0, map?.warm?.at?.[l.id] ?? 0)
  const marked = course.lessons.filter(l => ok(l) && map?.pick?.some(p => p.id === l.id))
  const rest = list.filter(l => !marked.includes(l)).sort((a, b) => touched(a) - touched(b))
  const pick = [...marked, ...rest].slice(0, WARM_MAX)
  return course.lessons.filter(l => pick.includes(l))
}

/** כתובת המשחק: בלי courseId/lessonId — כלום לא נשמר בשרת (בלי מטבעות, בלי דוח); childId — לדמות ולטוטוריאל */
export function warmupUrl(course: Course, lessons: Lesson[], childId: string): string {
  const s = lessons.map(l => ({ k: exerciseKey(l), i: l.icon, n: fill(course.ui.map.key, { key: l.key }), t: l.tagline, r: l.trick }))
  return `/practices/warmup.html?${new URLSearchParams({ childId, s: JSON.stringify(s) })}`
}

/** החימום הוצע / נעשה / ויתרו עליו היום, ומתי כל שיעור חומם (לעדיפות בפעם הבאה) */
export function warmDone(map: MapSave, lessons: Lesson[] | null, at = Date.now()): MapSave {
  const prev = map.warm?.at ?? {}
  const next = { ...prev }
  for (const l of lessons ?? []) next[l.id] = at
  return { ...map, warm: { day: today(), at: next } }
}

// ---- בדיקת ידע (שיעור 0, יפתח): פעם אחת, בכניסה הראשונה למפה. מבחן הפנדלים במצב ?mode=check (15.12.2026; לפני כן המקדש) ----
/** המזהה של לוח בדיקת הידע (בפעילות במפה הוא רץ בשלב WARM, כמו החזרה) */
export const CHECK_ID = 'check'
/** האבן של בדיקת הידע: זכוכית מגדלת (ממתינה לאישור) */
export const CHECK_ICON = 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z M15.3 15.3L20.5 20.5'

/** השיעורים שבבדיקה: כל מי שיש לו תרגילים, בסדר הקורס — בלי הפירוק (יפתח, 15.12) */
export function checkLessons(course: Course): Lesson[] {
  return course.lessons.filter(l => { const k = exerciseKey(l); return k != null && k !== 'decomp' })
}

/** כתובת בדיקת הידע: בעיטה לכל שיעור (k = התרגילים), ומספר השיעור (o) — להמלצה ״הרמה שלך מתאימה לשיעור N״ */
export function checkUrl(course: Course, childId: string): string {
  const s = checkLessons(course).map(l => ({ k: exerciseKey(l), o: course.lessons.indexOf(l) + 1 }))
  return `/practices/penalty.html?${new URLSearchParams({ childId, mode: 'check', s: JSON.stringify(s) })}`
}
