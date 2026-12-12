'use client'
import { fill, type Course } from '@/lib/course/content'
import type { ParentReport as Report } from '@/lib/course/report'
import { KeyStone } from './LessonPathLP'

type Kid = { id: string; name: string }

const TZ = 'Asia/Jerusalem'
const short = (iso: string) => new Date(iso).toLocaleDateString('he-IL', { timeZone: TZ, day: 'numeric', month: 'numeric' })

/** זמן בדקות ← טקסט */
function duration(min: number, ui: Course['ui']['parent']) {
  const h = Math.floor(min / 60), m = min % 60
  if (h === 0) return fill(ui.minutes, { m })
  if (h === 1) return fill(ui.hour1, { m })
  return fill(ui.hours, { h, m })
}

/** זמן בפעילות, בשניות ← ״פחות מדקה״ / ״7 דק׳״ / ״1 ש׳ ו־5 דק׳״ */
function stageTime(sec: number, ui: Course['ui']['parent']) {
  if (sec < 60) return ui.stageLess
  const min = Math.round(sec / 60), h = Math.floor(min / 60)
  return h ? fill(ui.stageHour, { h, m: min % 60 }) : fill(ui.stageMin, { m: min })
}

export default function ParentReport({ course, report, childName, kids, childId, childHref, basePath, sample }: {
  course: Course
  report: Report
  childName: string
  kids: Kid[]
  childId: string
  childHref: string
  basePath: string
  sample?: boolean
}) {
  const ui = course.ui.parent
  const lessonOf = (id: string) => course.lessons.find(l => l.id === id)!
  const cur = report.currentLessonId ? lessonOf(report.currentLessonId) : null
  const curIdx = cur ? course.lessons.indexOf(cur) : -1
  // הקומות שנבנו או שבונים: עד הקומה הנוכחית (או עד האחרונה שיש בה פעילות), מלמעלה למטה
  const lastActive = report.lessons.reduce((m, r, i) => r.status !== 'none' ? i : m, -1)
  const top = cur ? Math.max(curIdx, lastActive) : report.lessons.length - 1
  const floors = report.lessons.slice(0, top + 1).map((r, i) => ({ r, i })).reverse()
  const left = report.lessons.length - floors.length

  return (
    <main className="pr">
      <header className="pr-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pr-logo" src="/course/kidodo-logo.svg" alt="blocki" />
        <span className="pr-title">{ui.title}</span>
        <a className="pr-back" href={childHref}>{fill(ui.toChild, { name: childName })}</a>
      </header>

      {sample && <p className="pr-sample">{ui.sample}</p>}

      {kids.length > 1 && (
        <nav className="pr-kids">
          {kids.map(k => (
            <a key={k.id} href={`${basePath}?child=${k.id}`} className="press" data-sel={k.id === childId || undefined}
              aria-current={k.id === childId ? 'page' : undefined}>{k.name}</a>
          ))}
        </nav>
      )}

      <h1 className="pr-name">{childName}</h1>

      {/* מספרים בשורה אחת, בלי כרטיסים */}
      <section className="pr-facts">
        <div><b className="pr-pos">{duration(report.minutes, ui)}</b><span className="pr-flbl">{ui.time}</span></div>
        <div><b className="pr-pos">{report.solved}</b><span className="pr-flbl">{ui.solved}</span></div>
        <div><b><span className="pr-pos">{report.achieved}</span> {fill(ui.achievedOf, { n: '', total: course.lessons.length }).trim()}</b><span className="pr-flbl">{ui.achieved}</span></div>
        <div><b><span className="pr-pos">{report.activeDays7}</span> {fill(ui.activeDaysOf, { n: '' }).trim()}</b><span className="pr-flbl">{ui.activeDays}</span></div>
      </section>

      {/* המגדל: ראש העמוד = ראש המגדל. למעלה הקומה שבונים עכשיו, בתחתית היסוד (שיעור 1). design/README.md ״המסר״ */}
      <section>
        <h2 className="pr-h2">{fill(ui.tower, { name: childName })}</h2>
        {left > 0 && <div className="pr-ghost">{fill(ui.floorsLeft, { n: left })}</div>}
        {!cur && <p className="pr-alldone">{ui.allDone}</p>}
        <ol className="pr-tower" reversed>
          {floors.map(({ r, i }) => {
            const l = lessonOf(r.id)
            const total = r.stages.reduce((n, s) => n + s.seconds, 0)
            const tone = r.test == null ? 'none' : r.test > 85 ? 'good' : r.test > 50 ? 'mid' : 'low'
            const now = i === curIdx
            const help = report.help.some(h => h.id === r.id)
            return (
              <li key={r.id} className="pr-floor" data-state={r.status} data-now={now || undefined}>
                <div className="pr-fhead">
                  <KeyStone icon={l.icon} plain className="lp-stone pr-stone" />
                  <div className="pr-ftitle">
                    {now && <span className="pr-nowtag">{ui.now}</span>}
                    <span className="pr-key">{fill(course.ui.lessonNumber, { n: i + 1 })}</span>
                    <span className="pr-muted">{l.tagline}</span>
                    {now && report.nextStage && <span className="pr-next">{fill(ui.nextStage, { stage: ui.stages[String(report.nextStage) as keyof typeof ui.stages] })}</span>}
                  </div>
                  {/* הציון האחרון במבחן — ירוק מעל 85, צהוב־כהה מעל 50, אדום מתחת */}
                  <div className="pr-score" data-tone={tone}>
                    <span className="pr-score-label">{ui.testScore}</span>
                    <b>{r.test == null ? ui.noScore : r.test + '%'}</b>
                  </div>
                </div>
                <ul className="pr-checks">
                  {r.stages.map(s => (
                    <li key={s.stage} data-done={s.done || undefined}>
                      <span className="pr-box" aria-hidden>
                        {s.done && <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
                      </span>
                      <span>{ui.stages[String(s.stage) as keyof typeof ui.stages]}</span>
                      {s.seconds > 0 && <span className="pr-dur">{stageTime(s.seconds, ui)}</span>}
                    </li>
                  ))}
                </ul>
                {(r.solved > 0 || r.lastPct != null || r.lastAt || total > 0) && (
                  <dl className="pr-lines">
                    {total > 0 && <div><dt>{ui.lessonTime}</dt><dd className="pr-pos">{stageTime(total, ui)}</dd></div>}
                    {r.solved > 0 && <div><dt>{ui.lessonSolved}</dt><dd className="pr-pos">{r.solved}</dd></div>}
                    {r.lastPct != null && <div><dt>{ui.lastPct}</dt><dd className={r.lastPct >= 70 ? 'pr-pos' : undefined}>{r.lastPct}%</dd></div>}
                    {r.lastAt && <div><dt>{ui.lastAt}</dt><dd>{short(r.lastAt)}</dd></div>}
                  </dl>
                )}
                {help && <p className="pr-help"><b>{ui.help}:</b> {ui.helpLine}</p>}
              </li>
            )
          })}
        </ol>
      </section>
    </main>
  )
}
