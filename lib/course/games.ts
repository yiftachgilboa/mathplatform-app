// המשחקים בשלב 3 (21.12.2026, יפתח): לכל שיעור רשימה, וכל אחד מהם משוחק פעם אחת לפני המבחן (הסבב: lib/course/track.ts).
// הסדר (23.12.2026, יפתח): קודם המשחקים שמלמדים — לפני הראשי (lead), הראשי (stages.practice), והשאר שמתאימים למפתח (rotation) —
// ואחריהם משחקי התרגול (drill ב-rotation), וקרב הקסמים ראשון ביניהם. ראשי שהוא רק תרגול (פיראטים, מפלצות) בא מיד אחרי הקרב. הכול בקובץ הקורס.
// משחק שאינו הראשי מקבל ?key=<מפתח> ולוקח את התרגילים מ-public/practices/kidodo-exercises.js — רק המספרים משתנים.
// משחק חדש = שורה ב-rotation (והמשחק קורא את key, ראו practices/README.md ״המשחקים של שיעור״).
import type { Course, Lesson, RotationGame } from './content'
import type { MapSave } from './path'
import { gamesLeft } from './track'
import { exerciseKey } from './warmup'

export type { RotationGame }

/** העמוד של המשחק הראשי (בלי הפרמטרים) */
export function mainGame(lesson: Lesson): string | null {
  const p = lesson.stages.practice
  return p ? (p.href ?? `/games/${p.gameId}`) : null
}

/** כל המשחקים של השיעור, בסדר שבו הם מוצעים, בלי עותקים של אותו משחק (same) */
export function lessonGames(course: Course, lesson: Lesson): string[] {
  const main = mainGame(lesson)
  if (!main) return []
  const key = exerciseKey(lesson)
  if (!key) return [main]
  const lead = course.lead?.keys.includes(key) ? [course.lead.href] : []
  const fits = (course.rotation ?? []).filter(g => g.keys === 'all' || g.keys.includes(key))
  const isMain = (g: RotationGame) => g.href === main || !!g.same?.includes(main)
  const teach = fits.filter(g => !g.drill && !isMain(g)).map(g => g.href)
  const [first, ...drills] = fits.filter(g => g.drill && !isMain(g)).map(g => g.href)
  const mainDrill = fits.some(g => g.drill && isMain(g))
  const order = mainDrill ? [...lead, ...teach, first, main, ...drills] : [...lead, main, ...teach, first, ...drills]
  return [...new Set(order.filter(Boolean))]
}

/** איזה משחק עכשיו: הבא בסבב; כולם שוחקו (הילד בחר לשחק שוב) ← זה שהכי הרבה זמן לא שוחק. key = המפתח (הראשי משחק עם התרגילים שלו) */
export function pickGame(course: Course, lesson: Lesson, map: MapSave | null): { page: string; key: string | null } | null {
  const all = lessonGames(course, lesson)
  if (!all.length) return null
  const at = map?.games?.at ?? {}
  const fresh = all.filter(p => !map?.track?.[lesson.id]?.closed?.includes(p))   // לא את מה שסגר עכשיו
  const page = gamesLeft(course, lesson, map)[0] ?? (fresh.length ? fresh : all).reduce((best, p) => ((at[p] ?? 0) < (at[best] ?? 0) ? p : best))
  return { page, key: page === mainGame(lesson) ? null : exerciseKey(lesson) }
}

/** משחק נגמר: מתי שוחק כל עמוד */
export function gamePlayed(map: MapSave, page: string, at = Date.now()): MapSave {
  return { ...map, games: { at: { ...map.games?.at, [page]: at } } }
}
