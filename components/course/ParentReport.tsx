'use client'
import { fill, type Course } from '@/lib/course/content'
import type { ParentReport as Report } from '@/lib/course/report'

type Kid = { id: string; name: string }

const TZ = 'Asia/Jerusalem'
const short = (iso: string) => new Date(iso).toLocaleDateString('he-IL', { timeZone: TZ, day: 'numeric', month: 'numeric' })

function LessonIcon({ path, tint, deep, size = 44 }: { path: string; tint: string; deep: string; size?: number }) {
  return (
    <span className="pr-ico" style={{ background: tint, width: size, height: size }} aria-hidden>
      <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none" stroke={deep} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    </span>
  )
}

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

  return (
    <main className="pr">
      <header className="pr-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pr-logo" src="/course/kidodo-wordmark.png" alt="kidodo" />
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

      <section className="pr-time">
        <span className="pr-lbl">{ui.time}</span>
        <span className="pr-big pr-pos">{duration(report.minutes, ui)}</span>
      </section>

      <section className="pr-tiles">
        <div className="pr-tile">
          <span className="pr-num pr-pos">{report.solved}</span>
          <span className="pr-lbl">{ui.solved}</span>
        </div>
        <div className="pr-tile">
          <span className="pr-num"><b className="pr-pos">{report.achieved}</b> {fill(ui.achievedOf, { n: '', total: course.lessons.length }).trim()}</span>
          <span className="pr-lbl">{ui.achieved}</span>
        </div>
        <div className="pr-tile">
          <span className="pr-num"><b className="pr-pos">{report.activeDays7}</b> {fill(ui.activeDaysOf, { n: '' }).trim()}</span>
          <span className="pr-lbl">{ui.activeDays}</span>
        </div>
      </section>

      <section className="pr-card pr-now">
        <h2 className="pr-h2">{ui.now}</h2>
        {cur ? (
          <div className="pr-cur">
            <LessonIcon path={cur.icon} tint={cur.tint} deep={cur.deep} size={56} />
            <div>
              <p className="pr-key">{fill(course.ui.lessonNumber, { n: curIdx + 1 })}</p>
              <p className="pr-muted">{cur.tagline}</p>
              {report.nextStage && <p className="pr-next">{fill(ui.nextStage, { stage: ui.stages[String(report.nextStage) as keyof typeof ui.stages] })}</p>}
            </div>
          </div>
        ) : <p className="pr-key">{ui.allDone}</p>}

        {report.help.length > 0 && (
          <div className="pr-help">
            <h3 className="pr-h3">{ui.help}</h3>
            {report.help.map(h => {
              const l = lessonOf(h.id)
              return (
                <p key={h.id} className="pr-help-row">
                  <LessonIcon path={l.icon} tint={l.tint} deep={l.deep} size={32} />
                  <span><b>{fill(course.ui.lessonNumber, { n: course.lessons.indexOf(l) + 1 })}:</b> {ui.helpLine}</span>
                </p>
              )
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="pr-h2">{ui.lessons}</h2>
        <ul className="pr-list">
          {report.lessons.map((r, i) => {
            const l = lessonOf(r.id)
            const total = r.stages.reduce((n, s) => n + s.seconds, 0)
            const tone = r.test == null ? 'none' : r.test > 85 ? 'good' : r.test > 50 ? 'mid' : 'low'
            return (
              <li key={r.id} className="pr-lcard" data-state={r.status}>
                <div className="pr-lhead">
                  <LessonIcon path={l.icon} tint={l.tint} deep={l.deep} />
                  <span className="pr-key">{fill(course.ui.lessonNumber, { n: i + 1 })}</span>
                  {/* הציון האחרון במבחן — ירוק מעל 85, כתום מעל 50, אדום מתחת */}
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
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
