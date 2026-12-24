import { useSyncExternalStore } from 'react'
import { SHOP, practiceReward } from '@/lib/shop/config'
import { afterPlay, type Answer, type Progress } from './content'

/** זמני, לעמודי /worlds-test: ההתקדמות נשמרת בדפדפן הזה בלבד (העולם האמיתי: savedProgress.ts). איפוס: ‎?reset=1 */
const KEY = 'kidodo-worlds-test'
const EMPTY: Progress & { coins: number } = { stars: {}, played: [], coins: SHOP.startCoins }
let memo = { raw: '', value: EMPTY }

function read() {
  if (new URLSearchParams(location.search).has('reset')) {
    localStorage.removeItem(KEY)
    history.replaceState(null, '', location.pathname)
  }
  const raw = localStorage.getItem(KEY) ?? ''
  if (raw !== memo.raw) memo = { raw, value: raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY }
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
    onPlayed: async (id: string, answers: Answer[] = []) => {
      const now = read(), coins = answers.length ? practiceReward : 0
      save({ ...afterPlay(now, { topicId: id, stars: now.stars[id] ?? 0, answers }), coins: now.coins + coins })
      return coins
    },
    setCoins: (coins: number) => save({ coins }),
  }
}
