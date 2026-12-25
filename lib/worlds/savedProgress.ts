import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { afterDecide, shopAction, type ShopReply } from '@/lib/shop/client'
import type { ShopState } from '@/lib/shop/config'
import { afterPlay, afterSkip, levelOf, type Answer, type Level, type Play, type Progress } from './content'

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
    const res = await fetch('/api/worlds/play', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ childId, ...entry }), keepalive: true })
    if (res.status === 400) return 'bad'
    const r: Saved | null = res.ok ? await res.json() : null
    return r?.saved ? r : null
  } catch { return null }
}

export function useSavedProgress(childId: string, initial: Progress, initialShop: ShopState) {
  const [saved, setSaved] = useState(initial)
  const [shop, setShop] = useState(initialShop)
  const waiting = useSyncExternalStore(subscribe, () => read(childId), () => NONE)
  const { best, played, skipped } = useMemo(() => waiting.reduce((p, e) => (e.skip ? afterSkip(p, e.topicId) : afterPlay(p, e)), saved), [waiting, saved])

  // לפי הסדר, אחד בכל פעם
  const line = useRef<Promise<unknown>>(Promise.resolve())
  const paid = useRef(new Map<string, number>())
  const flush = useCallback(() => {
    const run = line.current.then(async () => {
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
    })
    line.current = run
    return run
  }, [childId])
  useEffect(() => {
    flush()
    window.addEventListener('online', flush)
    return () => window.removeEventListener('online', flush)
  }, [flush])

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

  const onShop = useCallback(async (a: { action: string; box?: string; take?: boolean }): Promise<ShopReply | null> => {
    if (a.action === 'decide') setShop(s => afterDecide(s, a.take === true))
    const r = await shopAction(childId, '', { ...a, world: true })
    if (r?.shop) setShop(r.shop)
    else if (r?.look) { const look = r.look; setShop(s => ({ ...s, look, pending: null })) }
    return r
  }, [childId])

  return { best, played, skipped, shop, onPlayed, onSkipped, onShop }
}
