// המשחקים בשלב 3 (15.12.2026, יפתח): בפעם הראשונה בכל יום — המשחק הראשי של השיעור (stages.practice);
// בסיבוב נוסף באותו יום — משחק אחר בסבב, מהמשחקים שמתאימים למפתח של השיעור (rotation בקובץ הקורס).
// משחק בסבב מקבל ?key=<מפתח> ולוקח את התרגילים מ-public/practices/kidodo-exercises.js — רק המספרים משתנים.
// משחק חדש לסבב = שורה ב-rotation (והמשחק קורא את key, ראו practices/README.md ״משחקים בסבב״).
import type { Course, Lesson, RotationGame } from './content'
import type { MapSave } from './path'
import { exerciseKey, today } from './warmup'

export type { RotationGame }

/** העמוד של המשחק הראשי (בלי הפרמטרים) */
export function mainGame(lesson: Lesson): string | null {
  const p = lesson.stages.practice
  return p ? (p.href ?? `/games/${p.gameId}`) : null
}

/** המשחק שבא לפני הראשי בשיעור הזה (19.12.2026, יפתח: הקופה, כשהראשי הוא רק תרגול מול מפלצות/פיראטים), או null */
export function leadGame(course: Course, lesson: Lesson): string | null {
  const key = exerciseKey(lesson), l = course.lead
  return key && l && l.keys.includes(key) && mainGame(lesson) ? l.href : null
}

/** המשחקים בסבב של השיעור (בלי הראשי ובלי עותק שלו), בסדר שבקובץ הקורס */
export function rotationFor(course: Course, lesson: Lesson): string[] {
  const key = exerciseKey(lesson)
  const main = mainGame(lesson)
  if (!key || !main) return []
  return (course.rotation ?? [])
    .filter(g => (g.keys === 'all' || g.keys.includes(key)) && g.href !== main && !g.same?.includes(main) && g.href !== leadGame(course, lesson))
    .map(g => g.href)
}

/** איזה משחק עכשיו: page = העמוד, key = המפתח (רק למשחק בסבב — הראשי משחק עם התרגילים שלו) */
export function pickGame(course: Course, lesson: Lesson, map: MapSave | null, day = today()): { page: string; key: string | null } | null {
  const main = mainGame(lesson)
  if (!main) return null
  const g = map?.games
  const today_ = g?.day === day
  const lead = leadGame(course, lesson)
  if (lead && !(today_ && g?.lead?.includes(lesson.id))) return { page: lead, key: exerciseKey(lesson) }   // first: the lead (the shop)
  const playedToday = today_ && !!g?.main?.includes(lesson.id)
  const pool = rotationFor(course, lesson)
  if (!playedToday || !pool.length) return { page: main, key: null }
  // the one not played for the longest time (never = first); a tie keeps the order of the course file
  const at = g?.at ?? {}
  const page = pool.reduce((best, p) => ((at[p] ?? 0) < (at[best] ?? 0) ? p : best))
  return { page, key: exerciseKey(lesson) }
}

/** משחק נגמר: הראשי (והמשחק שלפניו) נספרים להיום, ומתי שוחק כל עמוד (לסבב) */
export function gamePlayed(map: MapSave, lesson: Lesson, page: string, course?: Course, at = Date.now(), day = today()): MapSave {
  const g = map.games?.day === day ? map.games : { day, main: [] as string[], lead: [] as string[], at: map.games?.at ?? {} }
  const main = page === mainGame(lesson) && !g.main?.includes(lesson.id) ? [...(g.main ?? []), lesson.id] : (g.main ?? [])
  const lead = !!course && page === leadGame(course, lesson) && !g.lead?.includes(lesson.id) ? [...(g.lead ?? []), lesson.id] : (g.lead ?? [])
  return { ...map, games: { day, main, lead, at: { ...(g.at ?? {}), [page]: at } } }
}
