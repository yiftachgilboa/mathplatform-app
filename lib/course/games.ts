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

/** המשחקים בסבב של השיעור (בלי הראשי ובלי עותק שלו), בסדר שבקובץ הקורס */
export function rotationFor(course: Course, lesson: Lesson): string[] {
  const key = exerciseKey(lesson)
  const main = mainGame(lesson)
  if (!key || !main) return []
  return (course.rotation ?? [])
    .filter(g => (g.keys === 'all' || g.keys.includes(key)) && g.href !== main && !g.same?.includes(main))
    .map(g => g.href)
}

/** איזה משחק עכשיו: page = העמוד, key = המפתח (רק למשחק בסבב — הראשי משחק עם התרגילים שלו) */
export function pickGame(course: Course, lesson: Lesson, map: MapSave | null, day = today()): { page: string; key: string | null } | null {
  const main = mainGame(lesson)
  if (!main) return null
  const g = map?.games
  const playedToday = g?.day === day && !!g.main?.includes(lesson.id)
  const pool = rotationFor(course, lesson)
  if (!playedToday || !pool.length) return { page: main, key: null }
  // the one not played for the longest time (never = first); a tie keeps the order of the course file
  const at = g?.at ?? {}
  const page = pool.reduce((best, p) => ((at[p] ?? 0) < (at[best] ?? 0) ? p : best))
  return { page, key: exerciseKey(lesson) }
}

/** משחק נגמר: הראשי נספר להיום, ומתי שוחק כל עמוד (לסבב) */
export function gamePlayed(map: MapSave, lesson: Lesson, page: string, at = Date.now(), day = today()): MapSave {
  const g = map.games?.day === day ? map.games : { day, main: [] as string[], at: map.games?.at ?? {} }
  const main = page === mainGame(lesson) && !g.main?.includes(lesson.id) ? [...(g.main ?? []), lesson.id] : (g.main ?? [])
  return { ...map, games: { day, main, at: { ...(g.at ?? {}), [page]: at } } }
}
