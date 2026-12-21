// המסלול של הילד בשיעור (21.12.2026, יפתח): מה המערכת מציעה בתחנה הבאה.
// סרטון ← התנסות ← כל המשחקים של השיעור, פעם אחת כל אחד (lessonGames) ← מבחן.
// - לא הצליח בתרגיל האחרון של ההתנסות ← משחק אחד, ושוב ההתנסות.
// - מבחן שלא עבר ← סבב חדש של כל המשחקים, ושוב מבחן. יותר טעויות מנכון ← קודם שוב ההתנסות.
// רק מבחן שעבר מסיים שיעור. פונקציות טהורות; המצב נשמר במפה (map.track, לכל שיעור).
import type { Course, Lesson } from './content'
import { lessonGames } from './games'
import { pathStages, TEST, type MapSave, type Track } from './path'

const trackOf = (map: MapSave | null, id: string): Track => map?.track?.[id] ?? {}
const withTrack = (map: MapSave, id: string, t: Track): MapSave => ({ ...map, track: { ...map.track, [id]: t } })

/** המשחקים שעוד לא שוחקו בסבב הנוכחי של השיעור, בסדר */
export function gamesLeft(course: Course, lesson: Lesson, map: MapSave | null): string[] {
  const played = trackOf(map, lesson.id).games ?? []
  return lessonGames(course, lesson).filter(p => !played.includes(p))
}

/** איזה חלק מהמשחקים של הסבב כבר שוחק (0–1), לבר של שלב המשחק */
export function gamesProgress(course: Course, lesson: Lesson, map: MapSave | null): number {
  const all = lessonGames(course, lesson).length
  return all ? 1 - gamesLeft(course, lesson, map).length / all : 0
}

/** השלב שהמערכת בוחרת (החץ) */
export function recommend(course: Course, lesson: Lesson, done: number[], map: MapSave | null): number {
  const order = pathStages(lesson)
  const last = map?.last?.lessonId === lesson.id ? map.last : null
  // הצליח בשלב שבחר בעצמו (ילד גדול / הורה שקפץ) ← לא מחזירים אותו לסרטון ולהתנסות שדילג עליהם. נכשל ← כן
  const from = last?.ok ? last.stage : 0
  const first = order.find(s => s < 3 && s > from && !done.includes(s))
  if (first != null) return first
  if (trackOf(map, lesson.id).learn === 'now' && order.includes(2)) return 2
  return order.includes(3) && gamesLeft(course, lesson, map).length ? 3 : TEST
}

/** השלבים שמסומנים בווי בלוח: משחק — רק כשכל הסבב שוחק; התנסות שצריך לחזור עליה — לא */
export function shownDone(course: Course, lesson: Lesson, done: number[], map: MapSave | null): number[] {
  const again = trackOf(map, lesson.id).learn === 'now'
  return done.filter(s => !(s === 2 && again) && !(s === 3 && gamesLeft(course, lesson, map).length))
}

/** ההתנסות נגמרה. lastOk = התרגיל האחרון נפתר בלי טעות. לא ← אחרי משחק אחד היא חוזרת (אם נשאר משחק בסבב; אחרת המבחן יכריע) */
export function practiceDone(map: MapSave, course: Course, lesson: Lesson, lastOk: boolean): MapSave {
  const later = !lastOk && gamesLeft(course, lesson, map).length > 0
  return withTrack(map, lesson.id, { games: trackOf(map, lesson.id).games, ...(later ? { learn: 'later' as const } : {}) })
}

/** משחק נגמר: נספר בסבב, ואם ההתנסות מחכה לחזרה — עכשיו תורה */
export function gameDone(map: MapSave, lesson: Lesson, page: string): MapSave {
  const t = trackOf(map, lesson.id)
  return withTrack(map, lesson.id, { games: [...new Set([...(t.games ?? []), page])], ...(t.learn ? { learn: 'now' as const } : {}) })
}

/** המבחן נגמר: עבר ← הסבב נמחק; לא עבר ← סבב חדש, ואם היו יותר טעויות מנכון ← קודם ההתנסות */
export function testDone(map: MapSave, lesson: Lesson, passed: boolean, score?: { correct: number; wrong: number }): MapSave {
  if (!passed) return withTrack(map, lesson.id, score && score.wrong > score.correct ? { learn: 'now' } : {})
  const track = { ...map.track }
  delete track[lesson.id]
  return { ...map, track }
}

/** לבדיקה (דאבל־קליק על העיגול): שלב המשחק מסומן כאילו כל הסבב שוחק / מתאפס */
export function markGames(map: MapSave, course: Course, lesson: Lesson, on: boolean): MapSave {
  return withTrack(map, lesson.id, on ? { games: lessonGames(course, lesson) } : {})
}
