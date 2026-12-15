'use client'
import { useSwipe } from './useSwipe'

/**
 * טלפון: כרטיס השיעור המצומצם מעל המפה — שורה אחת ״שיעור 7 - מפתח ההיפוך״, ומתחת השלב והבר.
 * גרירה לרוחב על השורה העליונה מחליפה שיעור, על השורה התחתונה — שלב. נגיעה בשורה התחתונה מתחילה את השלב.
 */
export default function LessonMini({ number, title, stageLabel, done, progress, progressLabel, tint, deep, lesson, stage, skip, onStart }: {
  number: string; title: string; stageLabel: string; done: boolean
  progress: number; progressLabel: string; tint: string; deep: string
  lesson: { onPrev?: () => void; onNext?: () => void }
  stage: { onPrev?: () => void; onNext?: () => void }
  onStart: () => void
  /** בקצה השורה העליונה: ״חזרה קצרה״, ובזמן החזרה — ״מעבר לשיעור N״ */
  skip?: { label: string; onSkip: () => void }
}) {
  const sl = useSwipe(lesson.onPrev, lesson.onNext), ss = useSwipe(stage.onPrev, stage.onNext)
  return (
    <section className="m-mini" style={{ '--tint': tint, '--deep': deep } as React.CSSProperties}>
      <p className="m-mini-row" {...sl}><b>{number}</b> - {title}
        {skip && <button type="button" className="m-mini-skip" onClick={skip.onSkip}>{skip.label}</button>}</p>
      <div className="m-mini-row m-mini-stage" role="button" tabIndex={0} onClick={onStart}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onStart() } }} {...ss}>
        <span className="m-arrow" aria-hidden>◀</span>
        {done && <svg className="m-check" viewBox="0 0 20 20" aria-hidden><circle cx="10" cy="10" r="10" fill="#58C9AD" /><path d="M5.5 10.3l3 3 6-6.3" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>}
        <span className="m-mini-name">{stageLabel}</span>
        <div className="m-bar" role="progressbar" aria-label={progressLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <b style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      </div>
    </section>
  )
}
