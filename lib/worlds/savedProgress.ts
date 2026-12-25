import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { afterDecide, shopAction, type ShopReply } from '@/lib/shop/client'
import type { ShopState } from '@/lib/shop/config'
import { afterPlay, afterSkip, levelOf, type Answer, type Level, type Play, type Progress } from './content'
import { markSearched } from './searched'
import { WORTH, type Prize } from './treasure'

/**
 * ההתקדמות של ילד מחובר. כל קרב נכנס קודם לתור במכשיר ואז נשלח, ויוצא מהתור רק כשהשרת שמר אותו.
 * לכן אפשר לשחק גם כשהשמירה לא עובדת, והכוכבים נשארים על המסך גם אחרי רענון.
 */
type Entry = Play & { roundId: string; /** קרב שהתחיל, לפני שיודעים איך נגמר */ skip?: true }
const NONE: Entry[] = []
const keyOf = (childId: string) => `kidodo-worlds:${childId}`
let memo = { raw: '', value: NONE }

function read(childId: string): Entry[] {
  const raw = localStorage.getItem(keyOf(childId)) ?? ''
  if (raw !== memo.raw) memo = { raw, value: raw ? (JSON.parse(raw) as Entry[]).map(e => ({ ...e, level: levelOf(e) })) : NONE }
  return raw ? memo.value : NONE
}
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
function write(childId: string, list: Entry[]) {
  if (list.length) localStorage.setItem(keyOf(childId), JSON.stringify(list))
  else localStorage.removeItem(keyOf(childId))
  listeners.forEach(fn => fn())
}

type Saved = { saved: boolean; best: number[]; coins: number; shop: ShopState | null }
/** null = לשלוח שוב אחר כך. 'bad' = השרת לא יקבל את זה גם בפעם הבאה */
async function send(childId: string, entry: Entry): Promise<Saved | 'bad' | null> {
  try {
    const res = await fetch('/api/worlds/play', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ childId, ...entry }), keepalive: true, signal: AbortSignal.timeout(15_000) })
    if (res.status === 400) return 'bad'
    const r: Saved | null = res.ok ? await res.json() : null
    return r?.saved ? r : null
  } catch { return null }
}

/** מטמון שנמצא ועוד לא שולם (ה11). תור נפרד: מטמון לא תלוי בטבלאות של העולמות, ולא מחכה מאחורי קרב שלא נשמר */
type Found = { find: string; day: string; prize: Prize }
const foundKey = (childId: string) => `kidodo-found:${childId}`
const readFound = (childId: string): Found[] => JSON.parse(localStorage.getItem(foundKey(childId)) ?? '[]')
const writeFound = (childId: string, list: Found[]) => localStorage.setItem(foundKey(childId), JSON.stringify(list))
/** coins = כל המטבעות אצל השרת. null = לשלוח שוב אחר כך, 'bad' = השרת לא מכיר מטמון כזה */
async function claim(childId: string, { find, day }: Found): Promise<{ coins: number } | 'bad' | null> {
  try {
    const res = await fetch('/api/worlds/find', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ childId, find, day }), keepalive: true, signal: AbortSignal.timeout(10_000) })
    return res.ok ? await res.json() : res.status === 400 ? 'bad' : null
  } catch { return null }
}

/** found = מה שכבר נמצא היום, גם במכשיר אחר */
export function useSavedProgress(childId: string, initial: Progress, initialShop: ShopState, found: string[]) {
  const [saved, setSaved] = useState(initial)
  const [shop, setShop] = useState(initialShop)
  const waiting = useSyncExternalStore(subscribe, () => read(childId), () => NONE)
  const { best, played, skipped } = useMemo(() => waiting.reduce((p, e) => (e.skip ? afterSkip(p, e.topicId) : afterPlay(p, e)), saved), [waiting, saved])

  // לפי הסדר, אחד בכל פעם: קרבות, מטמונים וחנות, כי כל תשובה מביאה את מספר המטבעות, והאחרונה קובעת
  const line = useRef<Promise<unknown>>(Promise.resolve())
  const inLine = useCallback(<T,>(run: () => Promise<T>): Promise<T> => {
    const done = line.current.then(run, run)
    line.current = done
    return done
  }, [])
  const paid = useRef(new Map<string, number>())
  const flush = useCallback(() => inLine(async () => {
    for (let entry; (entry = read(childId)[0]);) {
      const { topicId, roundId, skip } = entry, r = await send(childId, entry)
      if (!r) return
      if (skip) { if (r !== 'bad') setSaved(s => afterSkip(s, topicId)) }
      else if (r !== 'bad') {
        paid.current.set(roundId, r.coins)
        setSaved(s => ({ best: { ...s.best, [topicId]: r.best }, played: s.played.includes(topicId) ? s.played : [...s.played, topicId], skipped: s.skipped.filter(id => id !== topicId) }))
        if (r.shop) { const { coins } = r.shop; setShop(s => ({ ...s, coins })) }
      }
      write(childId, read(childId).filter(e => e.roundId !== roundId))
    }
  }), [childId, inLine])

  // ---- המטמונים: נספרים מיד, וכשהשרת משלם הם עוברים למספר שלו ----
  const [owed, setOwed] = useState<Found[]>([])
  const flushFound = useCallback(() => inLine(async () => {
    for (let next; (next = readFound(childId)[0]);) {
      const { find, day } = next, r = await claim(childId, next)
      if (!r) return
      writeFound(childId, readFound(childId).filter(f => f.find !== find || f.day !== day))
      setOwed(readFound(childId))
      if (r !== 'bad') setShop(s => ({ ...s, coins: r.coins }))
    }
  }), [childId, inLine])
  const onFound = useCallback((find: string, day: string, prize: Prize) => {
    const list = [...readFound(childId), { find, day, prize }]
    writeFound(childId, list)
    setOwed(list)
    flushFound()
  }, [childId, flushFound])

  useEffect(() => {
    markSearched(childId, found)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- מה שמחכה במכשיר ידוע רק בדפדפן
    setOwed(readFound(childId))
    const all = () => { flushFound(); flush() }
    all()
    window.addEventListener('online', all)
    return () => window.removeEventListener('online', all)
  }, [childId, found, flush, flushFound])

  const onPlayed = useCallback(async (topicId: string, level: Level, answers: Answer[] = []) => {
    const roundId = crypto.randomUUID()
    write(childId, [...read(childId), { topicId, roundId, level, answers }])
    await flush()
    return paid.current.get(roundId) ?? 0
  }, [childId, flush])

  const passed = played.concat(skipped).join()
  const onSkipped = useCallback((topicId: string) => {
    if (passed.split(',').includes(topicId)) return
    write(childId, [...read(childId), { topicId, roundId: crypto.randomUUID(), level: 1, answers: [], skip: true }])
    flush()
  }, [childId, flush, passed])

  const onShop = useCallback(async (a: { action: string; box?: string; slot?: string; take?: boolean }): Promise<ShopReply | null> => {
    if (a.action === 'decide') setShop(s => afterDecide(s, a.take === true))
    const r = await inLine(() => shopAction(childId, '', { ...a, world: true }))
    if (r?.shop) setShop(r.shop)
    else if (r?.look) { const look = r.look; setShop(s => ({ ...s, look, pending: null })) }
    return r
  }, [childId, inLine])

  const all = useMemo(() => ({ ...shop, coins: shop.coins + owed.reduce((n, f) => n + WORTH[f.prize], 0) }), [shop, owed])
  return { best, played, skipped, shop: all, onPlayed, onSkipped, onFound, onShop }
}
