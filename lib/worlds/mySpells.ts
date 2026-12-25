// הקסמים שהילד למד (ה14): נשמרים במכשיר, ולילד מחובר גם בשרת. הכללים: spells.ts
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { BASIC, afterLesson, cleanSpells, parseSpells, type Lesson, type Spells } from './spells'

// ---- השמירה במכשיר, לכל ילד ----
const keyOf = (childId: string) => `kidodo-spells:${childId}`
const read = (childId: string) => localStorage.getItem(keyOf(childId)) ?? ''
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
function write(childId: string, s: Spells) {
  localStorage.setItem(keyOf(childId), JSON.stringify(s))
  listeners.forEach(fn => fn())
}
export const forgetSpells = (childId: string) => localStorage.removeItem(keyOf(childId))

export function useSpells(childId: string) {
  const raw = useSyncExternalStore(subscribe, () => read(childId), () => '')
  return {
    spells: useMemo(() => parseSpells(raw), [raw]),
    onLearned: useCallback((kind: Lesson, id: string) => write(childId, afterLesson(parseSpells(read(childId)), kind, id)), [childId]),
  }
}

// ---- העותק בשרת: שורה לכל קסם שנלמד, ״storm״ או ״gold:storm״ ----
const learnedOf = ({ known, gold }: Spells) => [...known.filter(id => id !== BASIC), ...gold.map(id => `gold:${id}`)]
/** ילד מחובר: מה שנלמד במכשיר אחר נכנס לכאן, ומה שנלמד כאן נשלח. לא נשלח? ננסה שוב בקסם הבא או בכניסה הבאה */
export function useSpellSync(childId: string, saved: string[]) {
  const raw = useSyncExternalStore(subscribe, () => read(childId), () => ''), sent = useRef(new Set(saved))
  useEffect(() => {
    const here = parseSpells(read(childId)), gold = saved.filter(v => v.startsWith('gold:')).map(v => v.slice(5)), known = saved.filter(v => !v.startsWith('gold:'))
    if ([...known, ...gold].every(id => here.known.includes(id)) && gold.every(id => here.gold.includes(id))) return
    // הקסם שפותח נשאר זה של המכשיר, אלא אם עוד לא נלמד בו כלום
    write(childId, cleanSpells({ known: [...here.known, ...known, ...gold], gold: [...here.gold, ...gold], first: here.known.length > 1 ? here.first : undefined }))
  }, [childId, saved])
  useEffect(() => {
    const learned = learnedOf(parseSpells(raw)).filter(v => !sent.current.has(v))
    if (!learned.length) return
    learned.forEach(v => sent.current.add(v))
    fetch('/api/worlds/spell', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ childId, learned }), keepalive: true, signal: AbortSignal.timeout(10_000) })
      .then(r => { if (!r.ok) throw r.status }).catch(() => learned.forEach(v => sent.current.delete(v)))
  }, [childId, raw])
}
