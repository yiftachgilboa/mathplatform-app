'use client'
import { useEffect, useRef, useState } from 'react'
import { useArt } from './LowPoly'
import { useSwipe } from './useSwipe'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

/**
 * ״Low Poly UI״ (9.12.2026; ברירת המחדל מ-12.12.2026): לוח השיעור עשוי מהחומרים של העולם.
 * סלע מהספרייה ועליו הסמל של המפתח (האייקון של השיעור מקובץ הקורס) חרוט באבן; השלבים אריחים משופעים
 * ולצדם ציר: הושלם (וי) / נוכחי (טבעת, אריח ירוק) / עתידי (עיגול ריק, אפור). הצבע מסמן מצב, האייקון — סוג.
 * אותם props כמו LessonPath (+ icon), כדי שאפשר יהיה להחליף ביניהם.
 */
export default function LessonPathLP({ title, number, icon, stages, labels, done, arrow, progress, progressLabel, onPick, onToggle, nav, stageSwipe, skip, lessonNo, lessonCount }: {
  title: string
  number: string
  /** האייקון של השיעור (path ב-viewBox 24) */
  icon: string
  stages: number[]
  labels: Record<string, string>
  done: number[]
  arrow: number
  progress: number
  progressLabel: string
  onPick: (stage: number) => void
  /** לבדיקה: דאבל־קליק על העיגול שליד השלב מסמן שנעשה / מחזיר (לחיצה על האריח עצמו מתחילה) */
  onToggle?: (stage: number) => void
  nav?: { prevLabel: string; nextLabel: string; onPrev?: () => void; onNext?: () => void }
  stageSwipe?: { onPrev?: () => void; onNext?: () => void }
  /** החימום: ״ויתור״ מתחת לשלבים (עד מחר) */
  skip?: { label: string; onSkip: () => void }
  /** מיקום השיעור בין כולם — קו התקדמות אפור מתחת לכפתורי המעבר */
  lessonNo?: number
  lessonCount?: number
}) {
  const [burst, setBurst] = useState(0)
  const prev = useRef(title)
  useEffect(() => {   // החלפת שיעור: פרטיקלים בצבע הטקסט מתפוצצים באזור הטקסט
    if (prev.current === title) return
    prev.current = title
    setBurst(n => n + 1)
    const t = setTimeout(() => setBurst(0), 900)
    return () => clearTimeout(t)
  }, [title])
  const sl = useSwipe(nav?.onPrev, nav?.onNext), ss = useSwipe(stageSwipe?.onPrev, stageSwipe?.onNext)
  return (
    <>
      <section className="lp-lesson">
        <div className="lp-head" {...sl}>
          <KeyStone icon={icon} />
          <div className="lp-title">
            <p className="lp-num">{number}</p>
            <p className="lp-key">{title}</p>
            {burst > 0 && (
              <span className="lp-burst" key={burst} aria-hidden>
                {Array.from({ length: 16 }, (_, i) => {
                  const a = (i / 16) * Math.PI * 2 + (i % 2) * .2, d = 34 + (i % 3) * 16
                  return <i key={i} style={{ ['--dx' as string]: `${Math.cos(a) * d * 1.6}px`, ['--dy' as string]: `${Math.sin(a) * d}px`, animationDelay: `${(i % 4) * 20}ms` }} />
                })}
              </span>
            )}
          </div>
        </div>
        <ol className="lp-steps" {...ss}>
          {stages.map(s => {
            const state = s === arrow ? 'cur' : done.includes(s) ? 'done' : 'next'
            return (
              <li key={s} data-state={state}>
                <button type="button" className="press lp-tile" aria-current={s === arrow ? 'step' : undefined}
                  onClick={() => onPick(s)}>
                  <span className="lp-face">
                    <svg className="lp-ico" viewBox="0 0 24 24" aria-hidden><path d={STAGE_ICON[s] ?? STAGE_ICON[1]} /></svg>
                    <span className="lp-label">{labels[s]}</span>
                    {s === arrow && (
                      <span className="lp-bar" role="progressbar" aria-label={progressLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
                        <b style={{ width: `${Math.round(progress * 100)}%` }} />
                      </span>
                    )}
                  </span>
                </button>
                <span className="lp-dot" aria-hidden onDoubleClick={() => onToggle?.(s)}>
                  {state === 'done' && <svg viewBox="0 0 20 20"><path d="M5.5 10.3l3 3 6-6.3" /></svg>}
                </span>
              </li>
            )
          })}
        </ol>
      </section>
      {skip && (
        <div className="lp-nav">
          <button type="button" onClick={skip.onSkip}>{skip.label}</button>
        </div>
      )}
      {nav && (nav.onPrev || nav.onNext) && (
        <div className="lp-nav">
          {nav.onPrev && <button type="button" onClick={nav.onPrev}><span aria-hidden>▲</span>{nav.prevLabel}</button>}
          {nav.onNext && <button type="button" onClick={nav.onNext}><span aria-hidden>▼</span>{nav.nextLabel}</button>}
        </div>
      )}
      {nav && lessonNo != null && lessonCount != null && lessonCount > 1 && (
        <div className="lp-lessons" aria-hidden>
          <span className="lp-lessons-dot" style={{ right: `${((lessonNo - 1) / (lessonCount - 1)) * 100}%` }}>{lessonNo}</span>
        </div>
      )}
    </>
  )
}

/** אייקוני השלבים, בקו אחד: סרטון, התנסות, משחק, תרגול ומבחן */
const STAGE_ICON: Record<number, string> = {
  1: 'M8 5.5v13l10.5-6.5z',
  2: 'M9 3h6 M10 3v6.2L4.8 18.3A1.8 1.8 0 0 0 6.4 21h11.2a1.8 1.8 0 0 0 1.6-2.7L14 9.2V3 M7.2 15h9.6',
  3: 'M6 11h4M8 9v4 M15 12h.01M18 10h.01 M17.3 5H6.7a4 4 0 0 0-3.96 3.4l-.9 6.4A2.6 2.6 0 0 0 4.4 18a2.6 2.6 0 0 0 2.1-1.1L8 15h8l1.5 1.9A2.6 2.6 0 0 0 19.6 18a2.6 2.6 0 0 0 2.56-3.2l-.9-6.4A4 4 0 0 0 17.3 5z',
  5: 'M9 3.5h6v3H9z M7.5 5H5v16h14V5h-2.5 M8.8 13.6l2.2 2.2 4.4-4.6',
}

const TILT = .3
const stones: Record<string, { svg: string; box: string }> = {}
/** סלע מהספרייה (פריים אחד, נשמר); בלי plain — עם שני שיחים קטנים */
function stoneArt(LP: any, plain = false) {
  const k = plain ? 'plain' : 'bush'
  if (stones[k]) return stones[k]
  const parts: [any, number, number][] = [[LP.make.rock({ size: 100, h: 1.05, seed: 7, rot: .5 }), 0, 0]]
  if (!plain) parts.push(
    [LP.make.bush({ size: 34, seed: 4, mat: LP.mat.leaf }), -46, 14],
    [LP.make.bush({ size: 26, seed: 9, mat: LP.mat.leaf }), 46, 16],
  )
  const list = parts.flatMap(([o, ox, oy]) => LP.facets(o, LP.camera({ a: TILT, ox, oy })))
  const b = LP.bounds(list)
  return (stones[k] = { svg: LP.polys(list), box: [b.x - 2, b.y - 2, b.w + 4, b.h + 4].map((n: number) => n.toFixed(1)).join(' ') })
}

/** הסמל של המפתח, חרוט בסלע: קו כהה מהחומר של האבן, וקצה בהיר מתחתיו */
export function KeyStone({ icon, plain, className = 'lp-stone' }: { icon: string; plain?: boolean; className?: string }) {
  const LP = useArt()
  const art = LP && stoneArt(LP, plain)
  return (
    <span className={className} aria-hidden>
      {art && <svg viewBox={art.box} preserveAspectRatio="xMidYMax meet" dangerouslySetInnerHTML={{ __html: art.svg }} />}
      <svg className="lp-carve" viewBox="0 0 24 24">
        <path d={icon} className="lp-carve-lo" />
        <path d={icon} className="lp-carve-hi" />
      </svg>
    </span>
  )
}
