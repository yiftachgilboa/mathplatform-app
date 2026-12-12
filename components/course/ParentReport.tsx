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
  const lakeW = Math.min(230, W * .3), sy = H * .66            // האגם: מקו המים (sy) ועד למטה, ברוחב lakeW בצד ימין
  const shoreT = W - lakeW, shoreB = W - lakeW * .5           // קו החוף האלכסוני
  const ca = Math.cos(.16), bottom = H + 6
  const rows = [  // הרכסים הרחוקים נגמרים לבד לפני האגם; הגבעות הקרובות ממלאות עד הקו ונחתכות בחוף
    { oy: H * .86, width: shoreT * 1.02, h: H * .66, count: Math.max(2, Math.round(shoreT / 170)), seed: 5, fog: .45, snow: .72, cx: shoreT * .5 },
    { oy: H * .94, width: shoreT * 1.08, h: H * .42, count: Math.max(3, Math.round(shoreT / 130)), seed: 13, fog: .18, snow: false, mat: LP.mat.leaf, cx: shoreT * .52 },
    { oy: H * 1.02, width: W * 1.3, h: H * .24, count: Math.max(4, Math.round(W / 100)), seed: 21, fog: 0, snow: false, mat: LP.mat.grass, cx: W * .5 },
  ]
  let hills = ''
  for (const { cx, ...r } of rows) hills += LP.draw(LP.make.ridge({ ...r, skirt: (bottom - r.oy) / ca }), LP.camera({ a: .16, ox: cx, oy: r.oy }))
  const c = (i: number) => 'rgb(' + LP.mat.water.stops[i].join(',') + ')'
  const sx = shoreT + (shoreB - shoreT) * ((sy) / H), mx = (sx + W) / 2, my = (sy + H) / 2
  const tri = (pts: number[][], f: string) => `<polygon points="${pts.map(q => q.map(n => n.toFixed(1)).join(',')).join(' ')}" fill="${f}"/>`
  const lake = tri([[sx, sy], [W, sy], [mx, my]], c(3)) + tri([[sx, sy], [mx, my], [shoreB, H]], c(2))
    + tri([[mx, my], [W, sy], [W, H]], c(2)) + tri([[mx, my], [W, H], [shoreB, H]], c(1))
  return `<defs><clipPath id="prshore"><polygon points="0,0 ${W},0 ${W},${sy.toFixed(1)} ${sx.toFixed(1)},${sy.toFixed(1)} ${shoreB},${H} 0,${H}"/></clipPath></defs>`
    + lake + `<g clip-path="url(#prshore)">${hills}</g>`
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
      const left = back ? Math.max(0, Math.round(back.right - t.left - 24)) : 0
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
        <div data-hop><b>{report.minutes}</b><span className="pr-flbl">{ui.factMin}</span></div>
        <div data-hop><b>{report.solved}</b><span className="pr-flbl">{ui.tileSolved}</span></div>
        <div data-hop><b dir="ltr">{report.achieved}<small> / {course.lessons.length}</small></b><span className="pr-flbl">{ui.factLessons}</span></div>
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
                  {r.test != null && <div className="pr-tile2" data-hop data-tone={tone}><b>{r.test}</b><span>{ui.testScore}</span></div>}
                  {r.solved > 0 && <div className="pr-tile2" data-hop><b>{r.solved}</b><span>{ui.tileSolved}</span></div>}
                  {total > 0 && <div className="pr-tile2" data-hop><b>{total < 60 ? '<1' : Math.round(total / 60)}</b><span>{ui.factMin}</span></div>}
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
