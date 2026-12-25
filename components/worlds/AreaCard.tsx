import { useEffect, useRef, useState } from 'react'
import { fill } from '@/lib/course/content'
import { WORLD_UI, gradeLetter, isDone, playedIn, stationsOf, topStars, type Area, type Progress, type World } from '@/lib/worlds/content'
import StarRow, { Back, Check } from './StarRow'

type Row = { id: string; name: string; mark?: React.ReactNode }

/** בתוך אזור: כל השיעורים שלו, עם התוצאה הכי טובה בכל אחד. לחיצה קופצת לשיעור */
export function AreaCard({ world, area, number, best, played, skipped, here, onGo }: Progress & {
  world: World; area: Area; number: number; here?: string; onGo: (stationId: string) => void
}) {
  const mark = (id: string) => topStars(best, id) ? <StarRow n={topStars(best, id)} /> : played.includes(id) ? <span role="img" aria-label={WORLD_UI.played}><Check /></span>
    : skipped.includes(id) && <span role="img" aria-label={WORLD_UI.skipped}><Back /></span>
  return <ListCard top={fill(WORLD_UI.area, { n: number })} title={area.name} label={WORLD_UI.topics} n={playedIn(area, played)} here={here} onGo={onGo}
    rows={stationsOf(world, area).map(s => ({ id: s.id, name: s.name, mark: mark(s.id) }))} />
}

/** במפה: כל הנושאים של הכיתה, בלי פירוט. מסומן מה שהושלם, והנושא שהדמות לידו */
export function GradeCard({ world, played, here, onGo }: { world: World; played: string[]; here: string; onGo: (areaId: string) => void }) {
  const done = world.areas.filter(a => isDone(a, played))
  return <ListCard top={fill(WORLD_UI.grade, { g: gradeLetter(world.grade) })} title={WORLD_UI.allAreas} label={WORLD_UI.allAreas} n={done.length} here={here} onGo={onGo}
    rows={world.areas.map(a => ({ id: a.id, name: a.name, mark: done.includes(a) && <span role="img" aria-label={WORLD_UI.done}><Check /></span> }))} />
}

/** כרטיס עם רשימה ללחיצה. בטלפון הוא שורה אחת, והרשימה נפתחת בכפתור */
function ListCard({ top, title, label, n, rows, here, onGo }: { top: string; title: string; label: string; n: number; rows: Row[]; here?: string; onGo: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const card = useRef<HTMLElement>(null), list = useRef<HTMLUListElement>(null), max = rows.length

  // הרשימה נגללת לשורה המסומנת. לא scrollIntoView, שגולל גם את הדף
  useEffect(() => {
    const ul = list.current, li = ul?.querySelector<HTMLElement>('[aria-current]')
    if (!ul || !li) return
    const a = ul.getBoundingClientRect(), b = li.getBoundingClientRect()
    if (b.top < a.top) ul.scrollTop += b.top - a.top
    else if (b.bottom > a.bottom) ul.scrollTop += b.bottom - a.bottom
  }, [here, open, n])

  // טלפון: הרשימה פתוחה מעל המפה, ונגיעה מחוץ לה סוגרת אותה
  useEffect(() => {
    if (!open) return
    const away = (e: Event) => { if (!card.current!.contains(e.target as Node)) setOpen(false) }
    window.addEventListener('pointerdown', away)
    return () => window.removeEventListener('pointerdown', away)
  }, [open])

  return (
    <section ref={card} className="lp-lesson w-card" data-open={open || undefined} onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
      <div className="w-head">
        <div>
          <div className="w-cardtop">
            <p className="lp-num">{top}</p>
            <span className="w-sum" role="img" aria-label={fill(WORLD_UI.opened, { n, max })}><bdi dir="ltr">{n} / {max}</bdi><Check /></span>
          </div>
          <h1 className="w-title">{title}</h1>
        </div>
        <button type="button" className="press c-light w-more" aria-expanded={open} aria-label={label} onClick={() => setOpen(o => !o)}>
          <svg viewBox="0 0 24 24" aria-hidden>{open ? <path d="M6 9l6 6 6-6" /> : <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />}</svg>
        </button>
      </div>
      <ul ref={list} className="w-topics" aria-label={label}>
        {rows.map(r => (
          <li key={r.id}>
            <button type="button" className="press w-go" aria-current={r.id === here ? 'location' : undefined} onClick={() => { setOpen(false); onGo(r.id) }}><span>{r.name}</span>{r.mark}</button>
          </li>
        ))}
      </ul>
    </section>
  )
}
