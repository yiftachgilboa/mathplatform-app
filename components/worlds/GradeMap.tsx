'use client'
import { useEffect, useRef } from 'react'
import { fill } from '@/lib/course/content'
import { MAX_STARS, WORLD_UI, gradeLetter, type World } from '@/lib/worlds/content'

/** זמני: רשימה במקום המפה המצוירת (משימה מ3 מחליפה את הקובץ הזה, עם אותם props) */
export default function GradeMap({ world, selected, stars, onSelect }: {
  world: World
  /** מיקום התחנה ברשימה */
  selected: number
  stars: Record<string, number>
  onSelect: (index: number) => void
}) {
  const box = useRef<HTMLDivElement>(null), opened = useRef(false)
  useEffect(() => {
    const el = box.current, row = el?.querySelector<HTMLElement>('[data-state=cur]')
    if (!el || !row) return
    const smooth = opened.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    opened.current = true
    el.scrollTo({ top: row.parentElement!.offsetTop + row.offsetTop - (el.clientHeight - row.offsetHeight) / 2, behavior: smooth ? 'smooth' : 'instant' })
  }, [selected])
  return (
    <div className="w-list" ref={box}>
      <ol className="lp-steps" aria-label={fill(WORLD_UI.stations, { g: gradeLetter(world.grade) })}>
        {world.stations.map((s, i) => {
          const done = (stars[s.id] ?? 0) >= MAX_STARS
          return (
            <li key={s.id} data-state={i === selected ? 'cur' : done ? 'done' : 'next'}>
              <button type="button" className="press lp-tile" aria-current={i === selected || undefined} onClick={() => onSelect(i)}>
                <span className="lp-face"><span className="w-no">{i + 1}</span><span className="lp-label">{s.name}</span></span>
              </button>
              <span className="lp-dot" aria-hidden>{done && i !== selected && <svg viewBox="0 0 20 20"><path d="M5.5 10.3l3 3 6-6.3" /></svg>}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
