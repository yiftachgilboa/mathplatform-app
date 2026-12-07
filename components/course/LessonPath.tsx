'use client'
import { useSwipe } from './useSwipe'

/**
 * עמוד הילד — לוח השיעור (מתחת לדמות): שם המפתח ומספר השיעור (לא כפתור), רשימת השלבים ובר.
 * החץ מסמן את מה שיתחיל ב״התחל״. לחיצה על שלב מזיזה את החץ — בשביל הורה / ילד גדול, ולכן זה לא נראה כמו כפתור.
 */
export default function LessonPath({ title, number, stages, labels, done, arrow, progress, progressLabel, tint, deep, onPick, onToggle, nav, stageSwipe }: {
  title: string
  number: string
  stages: number[]
  labels: Record<string, string>
  done: number[]
  arrow: number
  /** 0–1 */
  progress: number
  progressLabel: string
  tint: string
  deep: string
  onPick: (stage: number) => void
  /** לבדיקה: דאבל־קליק מסמן שהשלב נעשה / מחזיר */
  onToggle?: (stage: number) => void
  /** שיעור קודם / הבא — טקסט שקט מתחת לשלבים */
  nav?: { prevLabel: string; nextLabel: string; onPrev?: () => void; onNext?: () => void }
  /** גרירה לרוחב על רשימת השלבים: שלב קודם / הבא */
  stageSwipe?: { onPrev?: () => void; onNext?: () => void }
}) {
  const sl = useSwipe(nav?.onPrev, nav?.onNext), ss = useSwipe(stageSwipe?.onPrev, stageSwipe?.onNext)
  return (
    <>
    <section className="m-lesson" style={{ '--tint': tint, '--deep': deep } as React.CSSProperties}>
      <div {...sl}>
        <p className="m-key">{title}</p>
        <p className="m-num">{number}</p>
      </div>
      <ul className="m-steps" {...ss}>
        {stages.map(s => (
          <li key={s}>
            <button type="button" className="m-step" data-cur={s === arrow || undefined} data-done={done.includes(s) || undefined}
              aria-current={s === arrow ? 'step' : undefined} onClick={() => onPick(s)} onDoubleClick={() => onToggle?.(s)}>
              <span className="m-arrow" aria-hidden>◀</span>
              {done.includes(s) && (
                <svg className="m-check" viewBox="0 0 20 20" aria-hidden><circle cx="10" cy="10" r="10" fill="#58C9AD" /><path d="M5.5 10.3l3 3 6-6.3" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
              )}
              <span>{labels[s]}</span>
            </button>
            {s === arrow && (
              <div className="m-bar" role="progressbar" aria-label={progressLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
                <b style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
    {/* מחוץ לכרטיס, על הלבן: משולש כמו החץ של השלב, כלפי מעלה (קודם) / מטה (הבא) */}
    {nav && (nav.onPrev || nav.onNext) && (
      <div className="m-nav" style={{ '--deep': deep } as React.CSSProperties}>
        {nav.onPrev && <button type="button" onClick={nav.onPrev}><span className="m-tri" aria-hidden>▲</span>{nav.prevLabel}</button>}
        {nav.onNext && <button type="button" onClick={nav.onNext}><span className="m-tri" aria-hidden>▼</span>{nav.nextLabel}</button>}
      </div>
    )}
    </>
  )
}
