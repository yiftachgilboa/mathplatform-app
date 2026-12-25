'use client'
import { useEffect, useRef } from 'react'
import { fill } from '@/lib/course/content'
import type { Look } from '@/lib/shop/config'
import { WORLD_UI } from '@/lib/worlds/content'
import { SPELLS, spellName, type Lesson, type Spells } from '@/lib/worlds/spells'
import { SpellIcon } from './spellArt'

/** איך קוראים לקסם: קסם שהפך לזהב נקרא אחרת */
export const nameOf = (id: string, gold: boolean) => (gold ? fill(WORLD_UI.spellGold, { name: spellName(id) }) : spellName(id))

/**
 * ספר הקסמים הפתוח: בעמוד אחד הקסמים שהקוסם מציע, ובשני אלה שכבר נלמדו, עם מקום ריק לכל קסם שעוד לא.
 * אפשר לבחור גם במקשים 1 עד 3, כמו בקרב.
 */
export default function SpellBook({ LP, look, spells, kind, ids, onPick }: { LP: unknown; look: Look; spells: Spells; kind: Lesson; ids: string[]; onPick: (id: string) => void }) {
  const book = useRef<HTMLDivElement>(null)
  useEffect(() => { book.current!.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { const id = ids[Number(e.key) - 1]; if (id) onPick(id) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ids, onPick])
  return (
    <div ref={book} className="t-book" role="group" aria-label={WORLD_UI.book} tabIndex={-1}>
      <div className="t-page t-pick">
        <h2>{WORLD_UI.pickSpell[kind]}</h2>
        <div className="t-cards">
          {ids.map(id => (
            <button key={id} type="button" className="press t-spell" onClick={() => onPick(id)}>
              <SpellIcon LP={LP} look={look} id={id} gold={kind !== 'new'} /><span>{nameOf(id, kind === 'gold')}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="t-page t-mine">
        <h3>{WORLD_UI.mySpells}</h3>
        <ul>
          {[...spells.known, ...SPELLS.map(s => s.id).filter(id => !spells.known.includes(id))].map(id => {
            const mine = spells.known.includes(id), gold = spells.gold.includes(id)
            return <li key={id} aria-hidden={!mine} title={mine ? nameOf(id, gold) : undefined}>{mine && <><SpellIcon LP={LP} look={look} id={id} gold={gold} px={48} /><span className="sr-only">{nameOf(id, gold)}</span></>}</li>
          })}
        </ul>
      </div>
    </div>
  )
}
