'use client'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useRouter } from 'next/navigation'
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
  // החוף: קו אלכסוני אחד מראש המדרון (xTop, 0) דרך סוף ההר (shoreT, sy) ועד הקרקע (shoreB, H). הרכסים נחתכים בו,
  // והאגם הוא משולש מסוף ההר באלכסון לפינה הימנית התחתונה — בלי שום דבר מעליו (מתחת ללוגו נשאר ריק)
  const lakeW = Math.min(280, W * .34), sy = H * .55
  const shoreT = W - lakeW, shoreB = W - lakeW * .62
  const xTop = shoreT - (shoreB - shoreT) * sy / (H - sy)
  const ca = Math.cos(.16), bottom = H + 6
  const rows = [
    { oy: H * .86, width: shoreT * 1.1, h: H * .66, count: Math.max(2, Math.round(shoreT / 170)), seed: 5, fog: .45, snow: .72, cx: shoreT * .5 },
    { oy: H * .94, width: shoreT * 1.15, h: H * .42, count: Math.max(3, Math.round(shoreT / 130)), seed: 13, fog: .18, snow: false, mat: LP.mat.leaf, cx: shoreT * .52 },
    { oy: H * 1.02, width: W * 1.3, h: H * .24, count: Math.max(4, Math.round(W / 100)), seed: 21, fog: 0, snow: false, mat: LP.mat.grass, cx: W * .5 },
  ]
  let hills = ''
  for (const { cx, ...r } of rows) hills += LP.draw(LP.make.ridge({ ...r, skirt: (bottom - r.oy) / ca }), LP.camera({ a: .16, ox: cx, oy: r.oy }))
  const c = (i: number) => 'rgb(' + LP.mat.water.stops[i].join(',') + ')'
  const f = (n: number) => n.toFixed(1)
  const mx = shoreB + (W - shoreB) * .45, my = H
  const lake = `<polygon points="${f(shoreT)},${f(sy)} ${W},${H} ${f(mx)},${f(my)}" fill="${c(2)}"/>`
    + `<polygon points="${f(shoreT)},${f(sy)} ${f(mx)},${f(my)} ${f(shoreB)},${H}" fill="${c(1)}"/>`
  return `<defs><clipPath id="prshore"><polygon points="0,0 ${f(xTop)},0 ${f(shoreB)},${H} 0,${H}"/></clipPath></defs>`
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
      const left = back ? Math.round(back.right - t.left + 8) : 0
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

export default function ParentReport({ courseId = '', initialPick = [], course, report, childName, kids, childId, childHref, basePath, sample }: {
  courseId?: string
  initialPick?: { id: string; stage: number }[]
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
  const router = useRouter()
  // חזרה לדוח מהזיכרון של הדפדפן (ילד שנוסף בינתיים) → טוענים מחדש מהשרת
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) router.refresh() }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [router])
  const [pick, setPick] = useState(initialPick)
  // לחיצה על שלב: מסמנת/מבטלת. עד 2 — הסימון השלישי מבטל את הישן ביותר. נשמר במפה של הילד (sample = בלי שמירה)
  const toggle = (id: string, stage: number) => {
    const on = pick.some(p => p.id === id && p.stage === stage)
    const next = on ? pick.filter(p => !(p.id === id && p.stage === stage)) : [...pick, { id, stage }].slice(-2)
    setPick(next)
    if (!sample) fetch('/api/course/pick', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ childId, courseId, pick: next }) }).catch(() => {})
  }
  const lessonOf = (id: string) => course.lessons.find(l => l.id === id)!
  const cur = report.currentLessonId ? lessonOf(report.currentLessonId) : null
  const curIdx = cur ? course.lessons.indexOf(cur) : -1
  // הקומות שנבנו או שבונים: עד הקומה הנוכחית (או עד האחרונה שיש בה פעילות), מלמעלה למטה
  const lastActive = report.lessons.reduce((m, r, i) => r.status !== 'none' ? i : m, -1)
  const top = cur ? Math.max(curIdx, lastActive) : report.lessons.length - 1
  const floors = report.lessons.slice(0, top + 1).map((r, i) => ({ r, i })).reverse()

  // סיכום: מה עכשיו, ומה נלמד בפעם האחרונה (השיעור עם הפעילות האחרונה) ובאיזו רמת שליטה
  const lastRep = report.lessons.filter(r => r.lastAt).sort((a, b) => (b.lastAt as string).localeCompare(a.lastAt as string))[0]
  const lastLesson = lastRep ? lessonOf(lastRep.id) : null
  const summary = (
    <section className="pr-sum">
      <p>{cur && report.nextStage
        ? fill(ui.sumNow, { action: ui.actions[String(report.nextStage) as keyof typeof ui.actions], n: curIdx + 1 })
        : cur ? fill(ui.sumNow, { action: ui.actions['5'], n: curIdx + 1 }) : ui.allDone}</p>
      <p>{lastLesson && lastRep
        ? lastRep.mastery != null ? fill(ui.sumLast, { topic: lastLesson.tagline, pct: lastRep.mastery }) : fill(ui.sumLastNoPct, { topic: lastLesson.tagline })
        : ui.sumStart}</p>
    </section>
  )

  return (
    <main className="pr">
      <header className="pr-top">
        {/* נוף מהספרייה מאחורי הסרגל: מהקישור ועד הפינה מתחת ללוגו */}
        <Landscape />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pr-logo" src="/course/blocki-logo.svg" alt="blocki" />
        <a className="pr-back" href={childHref}>{fill(ui.toChild, { name: childName })}</a>
      </header>

      {sample && <p className="pr-sample">{ui.sample}</p>}

      <nav className="pr-kids">
        {kids.map(k => (
          <a key={k.id} href={`${basePath}?child=${k.id}`} className="press" data-sel={k.id === childId || undefined}
            aria-current={k.id === childId ? 'page' : undefined}>{k.name}</a>
        ))}
        <a href={`/course/${course.courseId}/welcome?new=1`} className="press">+ {course.ui.onboarding.newChild}</a>
      </nav>

      {summary}

      {/* המספרים: כל אחד באבן חתוכה משלו */}
      <section className="pr-facts">
        <div data-hop="self"><b>{report.minutes}</b><span className="pr-flbl">{ui.factMin}</span></div>
        <div data-hop="self"><b>{report.solved}</b><span className="pr-flbl">{ui.tileSolved}</span></div>
        <div data-hop="self"><b dir="ltr">{report.achieved}<small> / {course.lessons.length}</small></b><span className="pr-flbl">{ui.factLessons}</span></div>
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
                      <span className="pr-num">{fill(ui.lessonNum, { n: i + 1 })}</span>
                      <span className="pr-key">{l.tagline}</span>
                    </div>
                  </div>
                  <ul className="pr-checks">
                    {r.stages.map(s => {
                      const picked = pick.some(p => p.id === r.id && p.stage === s.stage)
                      return (
                      <li key={s.stage} data-done={s.done || undefined} data-pick={picked || undefined}>
                        <button type="button" className="pr-chk" aria-pressed={picked} aria-label={ui.pickAdd} onClick={() => toggle(r.id, s.stage)}>
                        <span className="pr-box" aria-hidden>
                          {(s.done || picked) && <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
                        </span>
                        <span>{ui.stages[String(s.stage) as keyof typeof ui.stages]}</span>
                        </button>
                      </li>
                    )})}
                  </ul>
                </div>
                {/* משמאל: הציון (הכי חשוב), תרגילים שנפתרו וזמן */}
                <div className="pr-fdata">
                  <div className="pr-tile2" data-hop="self" data-tone={tone}><b>{r.test ?? '–'}</b><span>{ui.testScore}</span></div>
                  <div className="pr-tile2" data-hop="self"><b>{r.solved}</b><span>{ui.tileSolved}</span></div>
                  <div className="pr-tile2" data-hop="self"><b>{total > 0 ? Math.max(2, Math.round(total / 60)) : 0}</b><span>{ui.factMin}</span></div>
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
