import { getCourse } from '@/lib/course/content'
import { buildReport, type AnswerRow, type ProgressRow, type TimeRow } from '@/lib/course/report'
import type { CourseState } from '@/lib/course/progress'
import ParentReport from '@/components/course/ParentReport'

/** זמני — דוח הורה בלי כניסה, עם נתוני דוגמה מומצאים (מסומן בעמוד). להסיר לפני השקה. */
export default function ReportTestPage() {
  const course = getCourse('kidodo-g1')!
  const L = course.lessons.map(l => l.id)
  const now = Date.now()
  const at = (daysAgo: number, min = 0) => new Date(now - daysAgo * 864e5 - min * 6e4).toISOString()

  // 3 שיעורים הושגו, הרביעי בתהליך עם דיוק נמוך, החמישי רק סרטון
  const state: CourseState = {
    done: { [L[0]]: [1, 2, 3], [L[1]]: [2, 3], [L[2]]: [1, 2, 3, 5], [L[3]]: [1, 2], [L[4]]: [1] },
    mastered: [L[0], L[1]], accuracy: { [L[0]]: 0.93, [L[1]]: 0.9, [L[2]]: 0.8, [L[3]]: 0.62 },
    testScore: { [L[2]]: 95 },
  }
  const answers: AnswerRow[] = []
  const plan: [number, number, number, number][] = [ // [lesson, daysAgo, count, correct%]
    [0, 13, 22, 80], [0, 12, 18, 92], [1, 10, 25, 88], [1, 9, 12, 95], [2, 7, 30, 82],
    [2, 5, 14, 90], [3, 3, 16, 60], [3, 2, 9, 70], [3, 0, 11, 64],
  ]
  for (const [li, d, n, pct] of plan)
    for (let i = 0; i < n; i++) answers.push({ lesson_id: L[li], stage: 3, correct: (i * 7) % n < (n * pct) / 100, created_at: at(d, i) })
  const progress: ProgressRow[] = [{ lesson_id: L[4], updated_at: at(1) }]

  const times: TimeRow[] = [[0, 1, 95], [0, 2, 420], [0, 3, 610], [1, 2, 300], [1, 3, 880], [2, 1, 90], [2, 2, 380], [2, 3, 1500], [2, 5, 240], [3, 1, 40], [3, 2, 700], [4, 1, 85]]
    .map(([li, stage, seconds]) => ({ lesson_id: L[li], stage, seconds }))
  const report = buildReport(course, state, answers, progress, times)
  return (
    <ParentReport sample course={course} report={report} childId="a" childName="נועה"
      kids={[{ id: 'a', name: 'נועה' }, { id: 'b', name: 'עירא' }]}
      childHref="/course/map-test" basePath="/course/report-test" />
  )
}
