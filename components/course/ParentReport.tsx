'use client'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { fill, type Course } from '@/lib/course/content'
import type { ParentReport as Report } from '@/lib/course/report'
import { KeyStone } from './LessonPathLP'
import { useArt } from './LowPoly'

/**
 * הנוף בסרגל, נבנה לפי הרוחב שלו (W × H פיקסלים): שלושה רכסים ארוכים מהספרייה (רכס מושלג, גבעות עלווה, גבעות דשא),
 * שממשיכים עד הקו התחתון בלי להשאיר לבן (skirt) ונחתכים בו בקו ישר — כמו הרקע במשחקים. בצד ימין הרכסים נגמרים
 * בקו אלכסוני, ומשם אגם יורד באלכסון עד הפינה הימנית התחתונה (מתחת ללוגו).
 */
function landSvg(LP: any, W: number, H: number) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const shoreTop = W - Math.min(260, W * .3), shoreBot = W - Math.min(150, W * .18)
  const ca = Math.cos(.16), bottom = H + 6
  const rows = [
    { oy: H * .84, width: W * 1.1, h: H * .62, count: Math.max(2, Math.round(W / 170)), seed: 5, fog: .45, snow: .72 },
    { oy: H * .94, width: W * 1.15, h: H * .42, count: Math.max(3, Math.round(W / 130)), seed: 13, fog: .18, snow: false, mat: LP.mat.leaf },
    { oy: H * 1.02, width: W * 1.2, h: H * .26, count: Math.max(4, Math.round(W / 100)), seed: 21, fog: 0, snow: false, mat: LP.mat.grass },
  ]
  let hills = ''
  for (const r of rows) hills += LP.draw(LP.make.ridge({ ...r, skirt: (bottom - r.oy) / ca }), LP.camera({ a: .16, ox: W / 2 - W * .06, oy: r.oy }))
  // אגם: משולשים שטוחים בגווני המים של הספרייה, מקו החוף האלכסוני עד הפינה
  const c = (i: number) => 'rgb(' + LP.mat.water.stops[i].join(',') + ')'
  const sy = H * .58, mx = (shoreTop + W) / 2
  const lake = [
    [[shoreTop + (shoreBot - shoreTop) * .42, sy], [W, sy], [mx, H * .8], c(2)],
    [[shoreTop + (shoreBot - shoreTop) * .42, sy], [mx, H * .8], [shoreBot, H], c(1)],
    [[mx, H * .8], [W, sy], [W, H], c(2)],
    [[mx, H * .8], [W, H], [shoreBot, H], c(1)],
  ].map(([p1, p2, p3, f]) => `<polygon points="${[p1, p2, p3].map(q => (q as number[]).map(n => n.toFixed(1)).join(',')).join(' ')}" fill="${f}"/>`).join('')
  const shine = `<polyline points="${(mx + 10).toFixed(1)},${(H * .7).toFixed(1)} ${(mx + 40).toFixed(1)},${(H * .7).toFixed(1)}" stroke="${c(3)}" stroke-width="2" stroke-linecap="round"/>`
  return `<defs><clipPath id="prshore"><polygon points="${(H * 1.2).toFixed(0)},0 ${shoreTop},0 ${shoreBot},${H} 0,${H}"/></clipPath></defs>`
    + lake + shine + `<g clip-path="url(#prshore)">${hills}</g>`
}
function Landscape() {
  const LP = useArt()
  const ref = useRef<SVGSVGElement>(null)
  // [רוחב, גובה, איפה מתחיל] — הנוף מתחיל אחרי הקישור ״לעמוד של…״ (משמאל) ומגיע עד הקצה הימני
  const [box, setBox] = useState<[number, number, number] | null>(null)
  useEffect(() => {
    const top = ref.current?.parentElement
    if (!top) return
    const measure = () => {
      const t = top.getBoundingClientRect(), back = top.querySelector('.pr-back')?.getBoundingClientRect()
      const left = back ? Math.round(back.right - t.left + 16) : 0
      setBox([Math.round(t.width - left), Math.round(t.height), left])
    }
    const ro = new ResizeObserver(measure)
    ro.observe(top)
    return () => ro.disconnect()
  }, [])
  const html = useMemo(() => (LP && box && box[0] > 40 ? landSvg(LP, box[0], box[1]) : ''), [LP, box])
  return <svg ref={ref} className="pr-land" style={box ? { left: box[2], width: box[0] } : undefined}
    viewBox={box ? `0 0 ${box[0]} ${box[1]}` : undefined} aria-hidden dangerouslySetInnerHTML={{ __html: html }} />
}

type Kid = { id: string; name: string }


/** זמן בדקות ← טקסט */
function duration(min: number, ui: Course['ui']['parent']) {
  const h = Math.floor(min / 60), m = min % 60
  if (h === 0) return fill(ui.minutes, { m })
  if (h === 1) return fill(ui.hour1, { m })
  return fill(ui.hours, { h, m })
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
        {/* נוף מהספרייה מאחורי הסרגל: מהקישור ועד הפינה מתחת ללוגו */}
        <Landscape />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pr-logo" src="/course/kidodo-logo.svg" alt="blocki" />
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
      <section className="pr-towerwrap" style={{ '--n': floors.length - 1 } as CSSProperties}>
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
                style={{ '--k': floors.length - 1 - p } as CSSProperties}>
                {/* מימין, באותו מקום בכל קומה: האבן, השם והשלבים */}
                <div className="pr-fside">
                  <div className="pr-fhead">
                    <KeyStone icon={l.icon} plain className="lp-stone pr-stone" />
                    <div className="pr-ftitle">
                      <span className="pr-key">{fill(ui.lessonTitle, { n: i + 1, key: l.key })}</span>
                      <span className="pr-muted">{l.tagline}</span>
                    </div>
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
                  {r.test != null && <div className="pr-tile2" data-tone={tone}><b>{r.test}</b><span>{ui.testScore}</span></div>}
                  {r.solved > 0 && <div className="pr-tile2"><b>{r.solved}</b><span>{ui.tileSolved}</span></div>}
                  {total > 0 && <div className="pr-tile2"><b>{total < 60 ? '<1' : Math.round(total / 60)}<small>{ui.tileMin}</small></b><span>{ui.tileTime}</span></div>}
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
