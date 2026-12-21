// דוח הורה: חישוב טהור מהתשובות וההתקדמות (משמש את השרת ואת עמוד הבדיקה).
import { availableStages, type Course } from './content'
import { recommend } from './track'
import type { MapSave } from './path'
import { isAchieved, currentLessonIndex, meterValue, PRACTICE_STAGE, type CourseState } from './progress'

export type AnswerRow = { lesson_id: string; stage: number; correct: boolean; created_at: string }
export type ProgressRow = { lesson_id: string; updated_at: string }
export type TimeRow = { lesson_id: string; stage: number; seconds: number }

export type DayActivity = { date: string; total: number; correct: number }
export type LessonReport = {
  id: string
  status: 'done' | 'active' | 'none'
  /** השלבים שיש בשיעור, ואיזה הושלם */
  stages: { stage: number; done: boolean; seconds: number }[]
  /** תרגילים שנפתרו (תשובות נכונות, כל השלבים) */
  solved: number
  /** אחוז תשובות נכונות במפגש התרגול האחרון (תרגול, ואם אין — התנסות), או null */
  lastPct: number | null
  test: number | null
  /** רמת השליטה: דיוק בתרגול, באחוזים (או null) */
  mastery: number | null
  lastAt: string | null
}
export type ParentReport = {
  /** זמן לימוד מההתחלה, בדקות (הערכה מזמני התשובות + סרטונים שנצפו) */
  minutes: number
  solved: number
  days: DayActivity[]
  lessons: LessonReport[]
  currentLessonId: string | null
  nextStage: number | null
  achieved: number
  activeDays7: number
  accuracy14: number | null
  /** שיעורים שלא הושגו, עם מספיק תשובות בתרגול ודיוק נמוך */
  help: { id: string; pct: number }[]
}

const DAYS = 14
const TZ = 'Asia/Jerusalem'
const HELP_MIN_ANSWERS = 10
const HELP_BELOW = 70
/** מרווח בין תשובות שעדיין נחשב לימוד רצוף; מעליו — מפגש חדש */
const SESSION_GAP = 10 * 6e4
/** זמן שמוסיפים לתשובה הראשונה במפגש (קריאת ההוראה, הסבר) */
const SESSION_START = 1
/** אורך משוער של סרטון הסבר, בדקות */
const VIDEO_MIN = 1.5

/** אחוז נכונות במפגש האחרון של שלב (תשובות בהפרש של פחות מ-SESSION_GAP) */
function lastSessionPct(list: AnswerRow[]): number | null {
  if (!list.length) return null
  const sorted = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at))
  const sess = [sorted[0]]
  for (let i = 1; i < sorted.length; i++) {
    if (Date.parse(sorted[i - 1].created_at) - Date.parse(sorted[i].created_at) > SESSION_GAP) break
    sess.push(sorted[i])
  }
  return Math.round((sess.filter(a => a.correct).length / sess.length) * 100)
}

/** YYYY-MM-DD לפי שעון ישראל */
export function dayKey(d: Date): string {
  return d.toLocaleDateString('en-CA', { timeZone: TZ })
}

export function buildReport(course: Course, state: CourseState, answers: AnswerRow[], progress: ProgressRow[], times: TimeRow[] = [], map: MapSave | null = null, now = new Date()): ParentReport {
  const secs: Record<string, number> = {}
  for (const t of times) secs[t.lesson_id + ':' + t.stage] = (secs[t.lesson_id + ':' + t.stage] ?? 0) + t.seconds
  // 14 ימים, הישן ראשון
  const days: DayActivity[] = []
  for (let i = DAYS - 1; i >= 0; i--) days.push({ date: dayKey(new Date(now.getTime() - i * 864e5)), total: 0, correct: 0 })
  const byDay = new Map(days.map(d => [d.date, d]))

  const count: Record<string, number> = {}
  const solved: Record<string, number> = {}
  const last: Record<string, string> = {}
  const practiceCount: Record<string, number> = {}
  const bump = (id: string, at: string) => { if (!last[id] || at > last[id]) last[id] = at }

  for (const a of answers) {
    count[a.lesson_id] = (count[a.lesson_id] ?? 0) + 1
    if (a.correct) solved[a.lesson_id] = (solved[a.lesson_id] ?? 0) + 1
    if (a.stage === PRACTICE_STAGE) practiceCount[a.lesson_id] = (practiceCount[a.lesson_id] ?? 0) + 1
    bump(a.lesson_id, a.created_at)
    const d = byDay.get(dayKey(new Date(a.created_at)))
    if (d) { d.total++; if (a.correct) d.correct++ }
  }
  const seen = new Set<string>()
  for (const p of progress) { bump(p.lesson_id, p.updated_at); seen.add(dayKey(new Date(p.updated_at))) }

  const lessons: LessonReport[] = course.lessons.map(l => {
    const done = state.done[l.id] ?? []
    const achieved = isAchieved(state, l.id)
    const mine = answers.filter(a => a.lesson_id === l.id)
    const p3 = mine.filter(a => a.stage === PRACTICE_STAGE)
    return {
      id: l.id,
      status: achieved ? 'done' : done.length || count[l.id] ? 'active' : 'none',
      stages: availableStages(l).map(s => ({ stage: s, done: done.includes(s), seconds: secs[l.id + ':' + s] ?? 0 })),
      solved: solved[l.id] ?? 0,
      lastPct: lastSessionPct(p3.length ? p3 : mine.filter(a => a.stage === 2)),
      test: state.testScore[l.id] ?? null,
      mastery: state.accuracy[l.id] == null ? null : Math.round((state.accuracy[l.id] as number) * 100),
      lastAt: last[l.id] ?? null,
    }
  })

  const achievedCount = lessons.filter(l => l.status === 'done').length
  const allDone = achievedCount === lessons.length
  const cur = allDone ? null : course.lessons[currentLessonIndex(course, state)]
  const nextStage = cur ? recommend(course, cur, state.done[cur.id] ?? [], map) : null   // אותה החלטה כמו במפה של הילד

  const recent = days.slice(-7)
  const total14 = days.reduce((s, d) => s + d.total, 0)
  const correct14 = days.reduce((s, d) => s + d.correct, 0)

  const help = lessons
    .filter(l => l.status !== 'done' && (practiceCount[l.id] ?? 0) >= HELP_MIN_ANSWERS && (state.accuracy[l.id] ?? 1) * 100 < HELP_BELOW)
    .map(l => ({ id: l.id, pct: meterValue(state, l.id) }))

  // זמן לימוד: רצפי תשובות + סרטונים שנצפו עד הסוף
  const ats = answers.map(a => Date.parse(a.created_at)).sort((a, b) => a - b)
  let ms = 0, starts = 0
  for (let i = 0; i < ats.length; i++) {
    const gap = i ? ats[i] - ats[i - 1] : Infinity
    if (gap <= SESSION_GAP) ms += gap; else starts++
  }
  const videos = Object.values(state.done).filter(st => st.includes(1)).length
  const minutes = Math.round(ms / 6e4 + starts * SESSION_START + videos * VIDEO_MIN)

  return {
    minutes,
    solved: Object.values(solved).reduce((a, b) => a + b, 0),
    days, lessons,
    currentLessonId: cur?.id ?? null,
    nextStage,
    achieved: achievedCount,
    activeDays7: recent.filter(d => d.total > 0 || seen.has(d.date)).length,
    accuracy14: total14 ? Math.round((correct14 / total14) * 100) : null,
    help,
  }
}
