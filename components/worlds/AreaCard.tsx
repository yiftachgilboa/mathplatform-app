import { useEffect, useRef, useState } from 'react'
import { fill } from '@/lib/course/content'
import { WORLD_UI, playedIn, stationsOf, topStars, type Area, type Progress, type World } from '@/lib/worlds/content'
import StarRow, { Back, Check } from './StarRow'

/**
 * כרטיס המידע: האזור שנבחר ותתי־הנושאים שלו עם התוצאה הכי טובה בכל אחד. בטלפון הרשימה נפתחת בכפתור.
 * במפה: כניסה לאזור. בתוך האזור (onJump): לחיצה על שיעור קופצת אליו, והשיעור שעומדים לידו מסומן.
 */
export default function AreaCard({ world, area, number, best, played, skipped, here, onStart, onJump }: Progress & {
  world: World
  area: Area
  number: number
  here?: string
  onStart: () => void
  onJump?: (stationId: string) => void
}) {
  const [open, setOpen] = useState(false)
  const card = useRef<HTMLElement>(null), list = useRef<HTMLUListElement>(null)
  const n = playedIn(area, played), max = area.stations.length, inside = !!onJump

  // הרשימה נגללת לשיעור שעומדים לידו. לא scrollIntoView, שגולל גם את הדף
  useEffect(() => {
    const ul = list.current, li = inside && ul?.querySelector<HTMLElement>('[aria-current]')
    if (!ul || !li) return
    const a = ul.getBoundingClientRect(), b = li.getBoundingClientRect()
    if (b.top < a.top) ul.scrollTop += b.top - a.top
    else if (b.bottom > a.bottom) ul.scrollTop += b.bottom - a.bottom
  }, [inside, here, open, best])

  // טלפון, בתוך אזור: הרשימה פתוחה מעל הטיול, ונגיעה בטיול סוגרת אותה
  useEffect(() => {
    if (!inside || !open) return
    const away = (e: Event) => { if (!card.current!.contains(e.target as Node)) setOpen(false) }
    window.addEventListener('pointerdown', away)
    return () => window.removeEventListener('pointerdown', away)
  }, [inside, open])

  const more = (
    <button type="button" className="press c-light w-more" aria-expanded={open} aria-label={WORLD_UI.topics} onClick={() => setOpen(o => !o)}>
      <svg viewBox="0 0 24 24" aria-hidden>{inside && open ? <path d="M6 9l6 6 6-6" /> : <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />}</svg>
    </button>
  )
  return (
    <section ref={card} className="lp-lesson w-card" data-open={open || undefined} onKeyDown={e => { if (inside && e.key === 'Escape') setOpen(false) }}>
      <div className="w-head">
        <div aria-live={inside ? undefined : 'polite'}>
          <div className="w-cardtop">
            <p className="lp-num">{fill(WORLD_UI.area, { n: number })}</p>
            <span className="w-sum" role="img" aria-label={fill(WORLD_UI.opened, { n, max })}><bdi dir="ltr">{n} / {max}</bdi><Check /></span>
          </div>
          <h1 className="w-title">{area.name}</h1>
        </div>
        {inside && more}
      </div>
      {/* הרשימה נגללת גם במקלדת */}
      <ul ref={list} className="w-topics" tabIndex={inside ? undefined : 0} aria-label={WORLD_UI.topics}>
        {stationsOf(world, area).map(s => {
          const row = <><span>{s.name}</span>
            {topStars(best, s.id) ? <StarRow n={topStars(best, s.id)} /> : played.includes(s.id) ? <span role="img" aria-label={WORLD_UI.played}><Check /></span>
              : skipped.includes(s.id) && <span role="img" aria-label={WORLD_UI.skipped}><Back /></span>}</>
          return (
            <li key={s.id}>
              {onJump
                ? <button type="button" className="press w-go" aria-current={s.id === here ? 'location' : undefined} onClick={() => { setOpen(false); onJump(s.id) }}>{row}</button>
                : row}
            </li>
          )
        })}
      </ul>
      {!inside && (
        <div className="w-actions">
          <button type="button" className="press c-primary w-start" onClick={onStart}>{WORLD_UI.start}</button>
          {more}
        </div>
      )}
    </section>
  )
}
