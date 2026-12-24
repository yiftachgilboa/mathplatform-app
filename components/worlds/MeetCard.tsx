import { useEffect, useRef } from 'react'
import { WORLD_UI, hasDuel, type Station } from '@/lib/worlds/content'

/** מה הדמות אומרת, והכניסה לקרב. את הרמה בוחרים שם. תחנה שעוד אין לה שאלות פותחת את המעבר בלי קרב */
export default function MeetCard({ station, onDuel, onPass, onClose }: { station: Station; onDuel: () => void; onPass: () => void; onClose: () => void }) {
  const go = useRef<HTMLButtonElement>(null), duel = hasDuel(station)
  useEffect(() => { go.current?.focus({ preventScroll: true }) }, [])
  return (
    <section className="lp-lesson a-meet" dir="rtl" role="dialog" aria-label={station.name} onKeyDown={e => { if (e.key === 'Escape') onClose() }}>
      <button type="button" className="press a-close" aria-label={WORLD_UI.close} onClick={onClose}><svg viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      <h2 className="w-title">{station.name}</h2>
      <p className="w-line"><Line text={station.line} /></p>
      {!duel && <p className="w-line">{WORLD_UI.noDuel}</p>}
      <button type="button" ref={go} className="press c-primary w-start" onClick={duel ? onDuel : onPass}>{duel ? WORLD_UI.duel : WORLD_UI.pass}</button>
    </section>
  )
}

/** תרגיל בתוך {} מוצג משמאל לימין */
export function Line({ text }: { text: string }) {
  return text.split(/\{([^}]*)\}/).map((t, i) => (i % 2 ? <bdi key={i} dir="ltr">{t}</bdi> : t))
}
