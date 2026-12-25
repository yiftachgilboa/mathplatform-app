import { dayAt } from './treasure'

/** במה הילד כבר חיפש היום, במכשיר הזה. מחר מתחילים מחדש, כי מוסתרים דברים אחרים */
const keyOf = (childId: string) => `kidodo-searched:${childId}`

export function searchedToday(childId: string): Set<string> {
  const { day, ids } = JSON.parse(localStorage.getItem(keyOf(childId)) ?? '{}')
  return new Set<string>(day === dayAt() ? ids : [])
}
export function markSearched(childId: string, finds: string[]) {
  const ids = searchedToday(childId), before = ids.size
  finds.forEach(f => ids.add(f))
  if (ids.size > before) localStorage.setItem(keyOf(childId), JSON.stringify({ day: dayAt(), ids: [...ids] }))
}
export const forgetSearched = (childId: string) => localStorage.removeItem(keyOf(childId))
