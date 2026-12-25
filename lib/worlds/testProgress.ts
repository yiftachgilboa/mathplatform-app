import { useSyncExternalStore } from 'react'
import { SHOP, duelCoins } from '@/lib/shop/config'
import { afterPlay, afterSkip, fromLevels, type Answer, type Level, type Progress } from './content'

/** זמני, לעמודי /worlds-test: ההתקדמות נשמרת בדפדפן הזה בלבד (העולם האמיתי: savedProgress.ts). איפוס: ‎?reset=1 */
const KEY = 'kidodo-worlds-test'
const EMPTY: Progress & { coins: number } = { best: {}, played: [], skipped: [], coins: SHOP.startCoins }
let memo = { raw: '', value: EMPTY }

/** מה שנשמר לפני סבב הערות 1: stars = מספר לתחנה */
const load = ({ stars, ...p }: Partial<typeof EMPTY> & { stars?: Record<string, number> }) =>
  ({ ...EMPTY, best: Object.fromEntries(Object.entries(stars ?? {}).map(([id, n]) => [id, fromLevels(n)])), ...p })

function read() {
  const url = new URL(location.href)
  if (url.searchParams.has('reset')) {
    localStorage.removeItem(KEY)
    url.searchParams.delete('reset')
    history.replaceState(null, '', url)
  }
  const raw = localStorage.getItem(KEY) ?? ''
  if (raw !== memo.raw) memo = { raw, value: raw ? load(JSON.parse(raw)) : EMPTY }
  return memo.value
}
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
function save(p: Partial<typeof EMPTY>) {
  localStorage.setItem(KEY, JSON.stringify({ ...read(), ...p }))
  listeners.forEach(fn => fn())
}

export function useTestProgress() {
  return {
    ...useSyncExternalStore(subscribe, read, () => EMPTY),
    onPlayed: async (topicId: string, level: Level, answers: Answer[] = []) => {
      const now = read(), coins = answers.length ? duelCoins(level) : 0
      save({ ...afterPlay(now, { topicId, level, answers }), coins: now.coins + coins })
      return coins
    },
    onSkipped: (topicId: string) => { const now = read(), next = afterSkip(now, topicId); if (next !== now) save(next) },
    setCoins: (coins: number) => save({ coins }),
  }
}
