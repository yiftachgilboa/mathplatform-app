'use client'
import type React from 'react'
import { fill, type Course } from '@/lib/course/content'
import type { ParentReport as Report } from '@/lib/course/report'
import { KeyStone } from './LessonPathLP'
import { useArt } from './LowPoly'

let land: { svg: string; box: string } | null = null
/** שלושה רכסים מהספרייה (רכס מושלג רחוק, גבעות ירוקות), קטנים ושלמים — בלי עצים, עננים ושמש. פריים אחד, נשמר. */
function landArt(LP: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
  if (land) return land
  const rows = [
    { oy: 0, width: 1700, h: 150, count: 9, seed: 5, fog: .45, snow: .74 },
    { oy: 26, width: 1800, h: 110, count: 11, seed: 13, fog: .2, snow: false, mat: LP.mat.leaf },
    { oy: 46, width: 1900, h: 70, count: 14, seed: 21, fog: 0, snow: false, mat: LP.mat.grass },
  ]
  const list = rows.flatMap(r => LP.facets(LP.make.ridge(r), LP.camera({ a: .16, ox: 0, oy: r.oy })))
  const b = LP.bounds(list)
  return (land = { svg: LP.polys(list), box: [b.x, b.y, b.w, b.h].map((n: number) => n.toFixed(1)).join(' ') })
}
function Landscape() {
  const LP = useArt()
  const art = LP && landArt(LP)
  return art
    ? <svg className="pr-land" viewBox={art.box} preserveAspectRatio="xMinYMax meet" aria-hidden dangerouslySetInnerHTML={{ __html: art.svg }} />
    : null
}

/** אייקונים בקו (24, קו 2) — שעון ורשימה עם וי */
const ICON = {
  clock: 'M12 7v5l3 2 M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0',
  solved: 'M9 11l2.5 2.5L16 9 M5 4h14v16H5z',
}
function Ico({ d }: { d: string }) {
  return <svg className="pr-ico2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
}

type Kid = { id: string; name: string }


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

  return (
    <main className="pr">
      <header className="pr-top">
        {/* הנוף של המשחקים (רכסים, גבעות, עצים), עדין מאחורי הסרגל */}
        <Landscape />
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

      {/* המספרים: כל אחד באבן חתוכה משלו */}
      <section className="pr-facts">
        <div><b className="pr-pos">{duration(report.minutes, ui)}</b><span className="pr-flbl">{ui.time}</span></div>
        <div><b className="pr-pos">{report.solved}</b><span className="pr-flbl">{ui.solved}</span></div>
        <div><b><span className="pr-pos">{report.achieved}</span> {fill(ui.achievedOf, { n: '', total: course.lessons.length }).trim()}</b><span className="pr-flbl">{ui.achieved}</span></div>
        <div><b><span className="pr-pos">{report.activeDays7}</span> {fill(ui.activeDaysOf, { n: '' }).trim()}</b><span className="pr-flbl">{ui.activeDays}</span></div>
      </section>

      {/* המגדל: ראש העמוד = ראש המגדל. צמוד לימין, מדורג משמאל, גג משני משולשים (כמו ראש האבן) ויסוד. design/README.md ״המסר״ */}
      <section className="pr-towerwrap" style={{ '--n': floors.length - 1 } as React.CSSProperties}>
        {!cur && <p className="pr-alldone">{ui.allDone}</p>}
        <div className="pr-roof" aria-hidden><i /><i /></div>
        <ol className="pr-tower" reversed>
          {floors.map(({ r, i }, p) => {
            const l = lessonOf(r.id)
            const total = r.stages.reduce((n, s) => n + s.seconds, 0)
            const tone = r.test == null ? 'none' : r.test > 85 ? 'good' : r.test > 50 ? 'mid' : 'low'
            const now = i === curIdx
            const help = report.help.some(h => h.id === r.id)
            return (
              <li key={r.id} className="pr-floor" data-state={r.status} data-now={now || undefined} data-top={p === 0 || undefined}
                style={{ '--k': floors.length - 1 - p } as React.CSSProperties}>
                {/* מימין, באותו מקום בכל קומה: האבן, השם והשלבים */}
                <div className="pr-fside">
                  <div className="pr-fhead">
                    <KeyStone icon={l.icon} plain className="lp-stone pr-stone" />
                    <span className="pr-key">{fill(ui.lessonTitle, { n: i + 1, key: l.key })}</span>
                  </div>
                  <ul className="pr-checks">
                    {r.stages.map(s => (
                      <li key={s.stage} data-done={s.done || undefined}>
                        <span className="pr-box" aria-hidden>
                          {s.done && <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
                        </span>
                        <span>{ui.stages[String(s.stage) as keyof typeof ui.stages]}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {/* משמאל: הציון (הכי חשוב), תרגילים שנפתרו וזמן */}
                <div className="pr-fdata">
                  {r.test != null && (
                    <div className="pr-score" data-tone={tone}>
                      <b>{r.test}</b>
                      <span>{ui.testScore}</span>
                    </div>
                  )}
                  {(r.solved > 0 || total > 0) && (
                    <dl className="pr-stats">
                      {r.solved > 0 && <div><Ico d={ICON.solved} /><dd>{r.solved}</dd><dt>{ui.lessonSolved}</dt></div>}
                      {total > 0 && <div><Ico d={ICON.clock} /><dd>{stageTime(total, ui)}</dd><dt>{ui.lessonTime}</dt></div>}
                    </dl>
                  )}
                  {help && <p className="pr-help">{ui.help}</p>}
                </div>
              </li>
            )
          })}
        </ol>
        <div className="pr-base" aria-hidden />
      </section>
    </main>
  )
}
