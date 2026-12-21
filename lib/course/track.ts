// המסלול של הילד בשיעור (21.12.2026, יפתח): מה המערכת מציעה בתחנה הבאה.
// סרטון ← התנסות ← כל המשחקים של השיעור, פעם אחת כל אחד (lessonGames) ← מבחן.
// - לא הצליח בתרגיל האחרון של ההתנסות ← משחק אחד, ושוב ההתנסות.
// - מבחן שלא עבר ← סבב חדש של כל המשחקים, ושוב מבחן. יותר טעויות מנכון ← קודם שוב ההתנסות.
// - סגר באמצע (לא לייאש ילד מתוסכל): סרטון בפעם השנייה ← ממשיכים בלעדיו; התנסות חוזרת, או בפעם השנייה ← משחק ורק אחריו ההתנסות;
//   מבחן בפעם השנייה והלאה ← משחק, ואז המבחן; משחק ← משחק אחר, והוא חוזר בסוף הסבב (נסגר שוב, או שאין אחר ← מוותרים עליו בסבב הזה).
// רק מבחן שעבר מסיים שיעור. פונקציות טהורות; המצב נשמר במפה (map.track, לכל שיעור).
import type { Course, Lesson } from './content'
import { lessonGames } from './games'
import { pathStages, TEST, type MapSave, type Track } from './path'

const trackOf = (map: MapSave | null, id: string): Track => map?.track?.[id] ?? {}
const withTrack = (map: MapSave, id: string, t: Track): MapSave => ({ ...map, track: { ...map.track, [id]: t } })

/** המשחקים שעוד לא שוחקו בסבב הנוכחי של השיעור, בסדר */
export function gamesLeft(course: Course, lesson: Lesson, map: MapSave | null): string[] {
  const { games = [], closed = [] } = trackOf(map, lesson.id)
  const left = lessonGames(course, lesson).filter(p => !games.includes(p))
  return [...left.filter(p => !closed.includes(p)), ...closed.filter(p => left.includes(p))]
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
  const t = trackOf(map, lesson.id)
  const waits = (s: number) => (s === 1 ? (t.video ?? 0) >= 2 : t.learn === 'later')   // סגר אותו: לא מציעים (את ההתנסות — עד אחרי משחק)
  const first = order.find(s => s < 3 && s > from && !done.includes(s) && !waits(s))
  if (first != null) return first
  if (t.learn === 'now' && order.includes(2)) return 2
  return order.includes(3) && (t.extra || gamesLeft(course, lesson, map).length) ? 3 : TEST
}

/** השלבים שמסומנים בווי בלוח: משחק — רק כשכל הסבב שוחק; התנסות שצריך לחזור עליה — לא */
export function shownDone(course: Course, lesson: Lesson, done: number[], map: MapSave | null): number[] {
  const again = trackOf(map, lesson.id).learn === 'now'
  return done.filter(s => !(s === 2 && again) && !(s === 3 && gamesLeft(course, lesson, map).length))
}

/** ההתנסות נגמרה. lastOk = התרגיל האחרון נפתר בלי טעות. לא ← אחרי משחק אחד היא חוזרת (אם נשאר משחק בסבב; אחרת המבחן יכריע) */
export function practiceDone(map: MapSave, course: Course, lesson: Lesson, lastOk: boolean): MapSave {
  const later = !lastOk && gamesLeft(course, lesson, map).length > 0
  return withTrack(map, lesson.id, { ...trackOf(map, lesson.id), learn: later ? 'later' : undefined })
}

/** משחק נגמר: נספר בסבב, ואם ההתנסות מחכה לחזרה — עכשיו תורה */
export function gameDone(map: MapSave, lesson: Lesson, page: string): MapSave {
  const t = trackOf(map, lesson.id)
  return withTrack(map, lesson.id, { ...t, games: [...new Set([...(t.games ?? []), page])], closed: t.closed?.filter(p => p !== page), learn: t.learn && 'now', extra: undefined })
}

/** נסגר באמצע. stage = מה להציע עכשיו (null = לפי המסלול) */
export function leftMidway(map: MapSave, course: Course, lesson: Lesson, done: number[], stage: number, page?: string): { map: MapSave; stage: number | null } {
  const t = trackOf(map, lesson.id)
  const next = (more: Track) => withTrack(map, lesson.id, { ...t, ...more })
  const game = (m: MapSave) => (gamesLeft(course, lesson, m).length ? 3 : null)
  if (stage === 1) {
    const video = (t.video ?? 0) + 1
    return { map: next({ video }), stage: video >= 2 || done.includes(1) ? null : 1 }
  }
  if (stage === 2) {
    const practice = (t.practice ?? 0) + 1
    if (practice < 2 && !done.includes(2)) return { map: next({ practice }), stage: 2 }
    const m = next({ practice, learn: 'later' })
    return { map: m, stage: game(m) }
  }
  if (stage === 3 && page && t.extra) {   // המשחק הנוסף שלפני המבחן: משחק אחר, ואם סגר את כולם — המבחן
    const closed = [...new Set([...(t.closed ?? []), page])]
    const more = lessonGames(course, lesson).some(p => !closed.includes(p))
    return { map: next(more ? { closed } : { closed: [], extra: undefined }), stage: more ? 3 : null }
  }
  if (stage === 3 && page) {
    const drop = t.closed?.includes(page) || !gamesLeft(course, lesson, map).some(p => p !== page)
    const m = next(drop ? { games: [...new Set([...(t.games ?? []), page])], closed: t.closed?.filter(p => p !== page) } : { closed: [...(t.closed ?? []), page] })
    return { map: m, stage: game(m) }
  }
  if (stage === TEST) {
    const test = (t.test ?? 0) + 1
    if (test < 2 || !lessonGames(course, lesson).length) return { map: next({ test }), stage: TEST }
    return { map: next(gamesLeft(course, lesson, map).length ? { test } : { test, extra: true, closed: [] }), stage: 3 }
  }
  return { map, stage }
}

/** המבחן נגמר: עבר ← הסבב נמחק; לא עבר ← סבב חדש, ואם היו יותר טעויות מנכון ← קודם ההתנסות */
export function testDone(map: MapSave, lesson: Lesson, passed: boolean, score?: { correct: number; wrong: number }): MapSave {
  const { video, practice, test } = trackOf(map, lesson.id)   // מה שסגר כבר — לא מתחילים לספור מחדש
  if (!passed) return withTrack(map, lesson.id, { video, practice, test, ...(score && score.wrong > score.correct ? { learn: 'now' as const } : {}) })
  const track = { ...map.track }
  delete track[lesson.id]
  return { ...map, track }
}

/** לבדיקה (דאבל־קליק על העיגול): שלב המשחק מסומן כאילו כל הסבב שוחק / מתאפס */
export function markGames(map: MapSave, course: Course, lesson: Lesson, on: boolean): MapSave {
  return withTrack(map, lesson.id, on ? { games: lessonGames(course, lesson) } : {})
}
