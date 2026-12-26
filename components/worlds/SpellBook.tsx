'use client'
import { useEffect, useMemo, useRef } from 'react'
import { fill } from '@/lib/course/content'
import type { Look } from '@/lib/shop/config'
import { WORLD_UI } from '@/lib/worlds/content'
import { spellName, type Lesson, type Spells } from '@/lib/worlds/spells'
import { BOOK, COVERS, OPEN, closedBook, openBook } from './bookArt'
import { Stamp } from './spellArt'

/** איך קוראים לקסם: קסם שהפך לזהב נקרא אחרת */
export const nameOf = (id: string, gold: boolean) => (gold ? fill(WORLD_UI.spellGold, { name: spellName(id) }) : spellName(id))

type Art = { LP: any; look: Look }   // eslint-disable-line @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל
const pct = (n: number, of: number) => `${(n / of * 100).toFixed(2)}%`

/**
 * בחירת הקסם (ה22): כל קסם הוא ספר סגור, והסמל שלו מוטבע בכריכה. w ו-h = המקום הפנוי בחדר.
 * hint = היד שמראה איפה לוחצים, רק בבחירה הראשונה. אפשר לבחור גם במקשים 1 עד 3, כמו בקרב.
 */
export default function SpellBooks({ LP, look, kind, ids, w, h, hint, onPick }: Art & { kind: Lesson; ids: string[]; w: number; h: number; hint: boolean; onPick: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current!.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { const id = ids[Number(e.key) - 1]; if (id) onPick(id) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ids, onPick])
  const gap = w < 560 ? 8 : 34, wide = Math.floor(Math.max(72, Math.min(200, (w - gap * (ids.length - 1)) / ids.length, (h - 100) * BOOK.w / BOOK.h)))
  return (
    <div ref={box} className="t-books" role="group" aria-label={WORLD_UI.pickSpell[kind]} tabIndex={-1}>
      <h2>{WORLD_UI.pickSpell[kind]}</h2>
      <div className="t-shelf" style={{ gap }}>
        {ids.map((id, i) => (
          <button key={id} type="button" className="t-spell" onClick={() => onPick(id)} style={{ width: wide, '--glow': COVERS[i % COVERS.length].glow, '--i': i } as React.CSSProperties}>
            <span className="t-cover" aria-hidden style={{ aspectRatio: `${BOOK.w}/${BOOK.h}` }}>
              <svg viewBox={`0 0 ${BOOK.w} ${BOOK.h}`} dangerouslySetInnerHTML={{ __html: closedBook(i) }} />
              <Stamp LP={LP} look={look} id={id} px={wide * BOOK.size / BOOK.w} style={{ left: pct(BOOK.x - 6 - BOOK.size / 2, BOOK.w), top: pct(BOOK.y + 2 - BOOK.size / 2, BOOK.h), width: pct(BOOK.size, BOOK.w) }} />
              {hint && !i && <svg className="t-hand" viewBox="0 0 44 62" dangerouslySetInnerHTML={{ __html: LP.flat.hand().inner }} />}
            </span>
            <span className="t-name">{nameOf(id, kind === 'gold')}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

/** אחרי הקסם: הספר הישן של הילד, ובו ההטבעות של כל הקסמים שהוא יודע. fresh = זה שנבחר עכשיו, והוא נטבע אחרון. ממשיכים בכפתור אחד */
export function OldBook({ LP, look, spells, fresh, title, w, h, onDone }: Art & { spells: Spells; fresh: string; title: string; w: number; h: number; onDone: () => void }) {
  const go = useRef<HTMLButtonElement>(null)
  useEffect(() => { go.current!.focus({ preventScroll: true }) }, [])
  const art = useMemo(openBook, []), wide = Math.floor(Math.min(600, w, Math.max(200, h - 128) * OPEN.w / OPEN.h)), k = wide / OPEN.w
  // חצי מההטבעות בכל עמוד, וככל שיש פחות הן גדולות יותר
  const { known, gold } = spells, first = Math.ceil(known.length / 2), cols = first > 2 ? 2 : 1, rows = Math.ceil(first / cols), size = Math.min((OPEN.pages[0].w - 12) / cols, (OPEN.pages[0].h - 12) / Math.max(rows, 1), 104) - 6
  return (
    <div className="t-books t-old" role="group" aria-label={WORLD_UI.book}>
      <h2>{title}</h2>
      <div className="t-open" style={{ width: wide, height: OPEN.h * k }}>
        <svg viewBox={`0 0 ${OPEN.w} ${OPEN.h}`} aria-hidden dangerouslySetInnerHTML={{ __html: art }} />
        {OPEN.pages.map((p, n) => (
          <ul key={n} style={{ left: p.x * k, top: p.y * k, width: p.w * k, height: p.h * k, gridTemplateColumns: `repeat(${cols},auto)` }}>
            {(n ? known.slice(first) : known.slice(0, first)).map(id => (
              <li key={id} title={nameOf(id, gold.includes(id))} data-fresh={id === fresh || undefined}>
                <Stamp LP={LP} look={look} id={id} px={size * k} paper style={{ width: size * k }} /><span className="sr-only">{nameOf(id, gold.includes(id))}</span>
              </li>
            ))}
          </ul>
        ))}
      </div>
      <button ref={go} type="button" className="press t-go" onClick={onDone}>{WORLD_UI.bookDone}</button>
    </div>
  )
}
