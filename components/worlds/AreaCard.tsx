import { useState } from 'react'
import { fill } from '@/lib/course/content'
import { MAX_STARS, WORLD_UI, starsIn, stationsOf, type Area, type Stars, type World } from '@/lib/worlds/content'

/** כרטיס המידע: האזור שנבחר, תתי־הנושאים שלו עם הכוכבים, וכניסה. בטלפון הרשימה נפתחת בכפתור */
export default function AreaCard({ world, area, number, stars, onStart }: { world: World; area: Area; number: number; stars: Stars; onStart: () => void }) {
  const [open, setOpen] = useState(false)
  const sum = starsIn(area, stars), max = area.stations.length * MAX_STARS
  return (
    <section className="lp-lesson w-card" data-open={open || undefined}>
      <div aria-live="polite">
        <div className="w-cardtop">
          <p className="lp-num">{fill(WORLD_UI.area, { n: number })}</p>
          <span className="w-sum" role="img" aria-label={fill(WORLD_UI.stars, { n: sum, max })}><bdi dir="ltr">{sum} / {max}</bdi><Star on /></span>
        </div>
        <h1 className="w-title">{area.name}</h1>
      </div>
      {/* הרשימה נגללת גם במקלדת */}
      <ul className="w-topics" tabIndex={0} aria-label={WORLD_UI.topics}>
        {stationsOf(world, area).map(s => (
          <li key={s.id}><span>{s.name}</span>
            <span className="w-stars" role="img" aria-label={fill(WORLD_UI.stars, { n: stars[s.id] ?? 0, max: MAX_STARS })}>{Array.from({ length: MAX_STARS }, (_, i) => <Star key={i} on={i < (stars[s.id] ?? 0)} />)}</span>
          </li>
        ))}
      </ul>
      <div className="w-actions">
        <button type="button" className="press c-primary w-start" onClick={onStart}>{WORLD_UI.start}</button>
        <button type="button" className="press c-light w-more" aria-expanded={open} aria-label={WORLD_UI.topics} onClick={() => setOpen(o => !o)}>
          <svg viewBox="0 0 24 24" aria-hidden><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></svg>
        </button>
      </div>
    </section>
  )
}

const Star = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" data-on={on || undefined} aria-hidden><path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.3-6 3.3 1.3-6.7-5-4.6 6.8-.8z" /></svg>
