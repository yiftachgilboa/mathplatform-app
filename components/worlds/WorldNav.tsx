'use client'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { fill } from '@/lib/course/content'
import { WORLD_UI, gradeLetter } from '@/lib/worlds/content'
import GradePicker from './GradePicker'

export type WorldLinks = { course: string; parent: string }

/**
 * הסרגל העליון (ה15): בחירת כיתה, הקורס ומסך ההורה.
 * מחשב: שלושה כפתורים, ובחירת הכיתה נפתחת מתחת לכפתור שלה. טלפון: כפתור תפריט אחד, ושלושתם בלוח שמתחתיו.
 * onLeave נקרא לפני שהקישור נפתח, ויכול לעצור אותו (preventDefault).
 */
export default function WorldNav({ grade, links, onGrade, onLeave }: {
  grade: number
  links: WorldLinks
  onGrade: (grade: number) => void
  onLeave: (e: MouseEvent<HTMLAnchorElement>) => void
}) {
  const [open, setOpen] = useState(false)
  const nav = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return
    const away = (e: Event) => { if (!nav.current!.contains(e.target as Node)) setOpen(false) }
    // לפני החנות של בית והמקדש, שגם הם נסגרים ב-Escape: לחיצה אחת סוגרת רק את הלוח
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation(); setOpen(false)
      nav.current!.querySelectorAll<HTMLElement>('[aria-expanded]').forEach(b => { if (b.offsetWidth) b.focus() })
    }
    window.addEventListener('pointerdown', away, true); window.addEventListener('focusin', away)
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('pointerdown', away, true); window.removeEventListener('focusin', away)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open])

  const toggle = { type: 'button', 'aria-expanded': open, onClick: () => setOpen(o => !o) } as const
  const go = (
    <>
      <a href={links.course} onClick={onLeave} className="press c-light c-parentbtn w-navbtn">
        <svg viewBox="0 0 24 24" aria-hidden><path d="M12 6.5C10 5 7 4.5 3 4.5v13c4 0 7 .5 9 2 2-1.5 5-2 9-2v-13c-4 0-7 .5-9 2zM12 6.5v13" /></svg>
        <span>{WORLD_UI.toCourse}</span>
      </a>
      <a href={links.parent} onClick={onLeave} className="press c-light c-parentbtn w-navbtn">
        <svg viewBox="0 0 24 24" aria-hidden><circle cx="9" cy="7" r="3.5" /><path d="M2.5 20v-1.5a6 6 0 0 1 9.5-4.9" /><circle cx="17" cy="13" r="2.5" /><path d="M12.5 20a4.5 4.5 0 0 1 9 0" /></svg>
        <span>{WORLD_UI.toParent}</span>
      </a>
    </>
  )
  return (
    <nav ref={nav} className="w-nav" aria-label={WORLD_UI.menu}>
      <button {...toggle} className="press c-light w-menubtn" aria-label={WORLD_UI.menu}>
        <svg viewBox="0 0 24 24" aria-hidden>{open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
      </button>
      <button {...toggle} className="press c-light c-parentbtn w-navbtn" aria-label={`${WORLD_UI.pickGrade}, ${fill(WORLD_UI.grade, { g: gradeLetter(grade) })}`}>
        <span>{fill(WORLD_UI.grade, { g: gradeLetter(grade) })}</span>
        <svg viewBox="0 0 24 24" aria-hidden><path d={open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} /></svg>
      </button>
      {open && (
        <div className="w-navpanel">
          <p>{WORLD_UI.pickGrade}</p>
          <GradePicker grade={grade} onPick={g => { setOpen(false); if (g !== grade) onGrade(g) }} />
          <div className="w-navgo">{go}</div>
        </div>
      )}
      {go}
    </nav>
  )
}
