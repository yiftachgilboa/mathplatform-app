import { useState } from 'react'
import { fill } from '@/lib/course/content'
import { WORLD_UI, openIn, stationsOf, topStars, type Area, type Progress, type World } from '@/lib/worlds/content'
import StarRow, { Check } from './StarRow'

/** כרטיס המידע: האזור שנבחר, תתי־הנושאים שלו עם התוצאה הכי טובה בכל אחד, וכניסה. בטלפון הרשימה נפתחת בכפתור */
export default function AreaCard({ world, area, number, best, played, onStart }: Progress & { world: World; area: Area; number: number; onStart: () => void }) {
  const [open, setOpen] = useState(false)
  const n = openIn(area, played), max = area.stations.length
  return (
    <section className="lp-lesson w-card" data-open={open || undefined}>
      <div aria-live="polite">
        <div className="w-cardtop">
          <p className="lp-num">{fill(WORLD_UI.area, { n: number })}</p>
          <span className="w-sum" role="img" aria-label={fill(WORLD_UI.opened, { n, max })}><bdi dir="ltr">{n} / {max}</bdi><Check /></span>
        </div>
        <h1 className="w-title">{area.name}</h1>
      </div>
      {/* הרשימה נגללת גם במקלדת */}
      <ul className="w-topics" tabIndex={0} aria-label={WORLD_UI.topics}>
        {stationsOf(world, area).map(s => (
          <li key={s.id}><span>{s.name}</span>
            {topStars(best, s.id) ? <StarRow n={topStars(best, s.id)} /> : played.includes(s.id) && <span role="img" aria-label={WORLD_UI.played}><Check /></span>}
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
