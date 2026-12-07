'use client'
import { useState } from 'react'
import { fill, type Course } from '@/lib/course/content'
import type { ParentReport as Report, DayActivity } from '@/lib/course/report'

type Kid = { id: string; name: string }

const TZ = 'Asia/Jerusalem'
const dateOf = (d: string) => new Date(`${d}T12:00:00Z`)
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

/** עמודה לכל יום: גובה = מספר התשובות. סדרה אחת, בלי מקרא; הפרטים בריחוף ובטבלה לקוראי מסך. */
function Activity({ days, ui }: { days: DayActivity[]; ui: Course['ui']['parent'] }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(...days.map(d => d.total), 1)
  const W = 28, GAP = 8, H = 120
  const width = days.length * (W + GAP) - GAP
  const tip = (d: DayActivity) => fill(ui.activityTip, {
    date: dateOf(d.date).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'numeric' }),
    total: d.total, correct: d.correct,
  })
  const empty = days.every(d => d.total === 0)
  return (
    <section className="pr-card">
      <h2 className="pr-h2">{ui.activity}</h2>
      {empty ? <p className="pr-muted">{ui.activityEmpty}</p> : (
        <div className="pr-chart">
          <p className="pr-tip" aria-hidden>{hover != null ? tip(days[hover]) : ' '}</p>
          <svg viewBox={`0 0 ${width} ${H + 24}`} width="100%" role="img" aria-label={ui.activity} style={{ direction: 'ltr', maxWidth: 560 }}>
            <text x={0} y={10} textAnchor="start" className="pr-axis">{max}</text>
            <line x1={0} x2={width} y1={H} y2={H} stroke="var(--line-2)" />
            {days.map((d, i) => {
              const x = (days.length - 1 - i) * (W + GAP) // מימין לשמאל: היום משמאל
              const h = d.total ? Math.max(4, (d.total / max) * (H - 18)) : 0
              const dim = hover != null && hover !== i
              return (
                <g key={d.date} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onClick={() => setHover(i)}>
                  <rect x={x - GAP / 2} y={0} width={W + GAP} height={H + 24} fill="transparent" />
                  {h > 0 && <path d={`M${x},${H} v${-(h - 4)} q0,-4 4,-4 h${W - 8} q4,0 4,4 v${h - 4} z`}
                    fill="var(--primary)" opacity={dim ? 0.35 : 1} />}
                  <text x={x + W / 2} y={H + 18} textAnchor="middle" className="pr-axis">
                    {dateOf(d.date).toLocaleDateString('he-IL', { weekday: 'narrow' })}
                  </text>
                </g>
              )
            })}
          </svg>
          <table className="sr-only">
            <tbody>{days.map(d => <tr key={d.date}><td>{tip(d)}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </section>
  )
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

      <section className="pr-tiles">
        <div className="pr-tile">
          <span className="pr-num">{fill(ui.achievedOf, { n: report.achieved, total: course.lessons.length })}</span>
          <span className="pr-lbl">{ui.achieved}</span>
        </div>
        <div className="pr-tile">
          <span className="pr-num">{fill(ui.activeDaysOf, { n: report.activeDays7 })}</span>
          <span className="pr-lbl">{ui.activeDays}</span>
        </div>
        <div className="pr-tile">
          <span className="pr-num">{report.accuracy14 == null ? ui.noData : `${report.accuracy14}%`}</span>
          <span className="pr-lbl">{ui.accuracy}</span>
        </div>
      </section>

      <section className="pr-card pr-now">
        <h2 className="pr-h2">{ui.now}</h2>
        {cur ? (
          <div className="pr-cur">
            <LessonIcon path={cur.icon} tint={cur.tint} deep={cur.deep} size={56} />
            <div>
              <p className="pr-key">{fill(course.ui.lessonTitle, { key: cur.key })} · {fill(course.ui.lessonNumber, { n: curIdx + 1 })}</p>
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
                  <span><b>{fill(course.ui.lessonTitle, { key: l.key })}:</b> {fill(ui.helpLine, { pct: h.pct })}</span>
                </p>
              )
            })}
          </div>
        )}
      </section>

      <Activity days={report.days} ui={ui} />

      <section className="pr-card">
        <h2 className="pr-h2">{ui.lessons}</h2>
        <ul className="pr-list">
          {report.lessons.map((r, i) => {
            const l = lessonOf(r.id)
            return (
              <li key={r.id} className="pr-row" data-state={r.status}>
                <LessonIcon path={l.icon} tint={l.tint} deep={l.deep} />
                <div className="pr-row-main">
                  <p className="pr-row-head">
                    <span className="pr-key">{fill(course.ui.lessonTitle, { key: l.key })}</span>
                    <span className="pr-n">{fill(course.ui.lessonNumber, { n: i + 1 })}</span>
                    <span className="pr-status" data-state={r.status}>
                      {r.status === 'done' && <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
                      {ui.status[r.status]}
                    </span>
                  </p>
                  <p className="pr-stages">
                    {r.stages.map(s => (
                      <span key={s.stage} data-done={s.done || undefined}>
                        {s.done && <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
                        {ui.stages[String(s.stage) as keyof typeof ui.stages]}
                      </span>
                    ))}
                  </p>
                  {r.status !== 'none' && (
                    <dl className="pr-facts">
                      {r.practice != null && <div><dt>{ui.practiceAcc}</dt><dd>{r.practice}%</dd></div>}
                      {r.test != null && <div><dt>{ui.testScore}</dt><dd>{r.test}%</dd></div>}
                      {r.answers > 0 && <div><dd>{fill(ui.answers, { n: r.answers })}</dd></div>}
                      {r.lastAt && <div><dt>{ui.lastAt}</dt><dd>{short(r.lastAt)}</dd></div>}
                    </dl>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
