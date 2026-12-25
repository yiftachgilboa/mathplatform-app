import { useSyncExternalStore } from 'react'

/**
 * הדרך חזרה מהקורס לעולמות, רק למי שהגיע משם ורק בלשונית הזאת (ה15).
 * העולמות עוד לא מקושרים לילדים (ע3), ולכן מי שלא בא מהם לא רואה שום שינוי בקורס.
 */
const KEY = 'kidodo-from-worlds'
const TEST = '/worlds-test'

/** יוצאים מהעולמות: לאן לחזור, ואיזה ילד */
export function leaveWorlds(childId: string) {
  const u = new URL(window.location.href)
  // הילד מפורש בכתובת, כדי שלא יחזרו לאח
  if (u.pathname !== TEST) u.searchParams.set('child', childId)
  try { sessionStorage.setItem(KEY, JSON.stringify({ childId, href: u.pathname + u.search })) } catch { /* בלי אחסון: חוזרים עם הדפדפן */ }
}

function read(childId: string, test: boolean): string | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null')
    if (test) return /^\/worlds-test(\?|$)/.test(s.href) ? s.href : null
    return s.childId === childId && /^\/worlds\/[1-6]\?/.test(s.href) ? s.href : null
  } catch { return null }
}

const never = () => () => {}
/** הכתובת לחזור אליה, או null */
export const useWayBack = (childId: string, test = false) => useSyncExternalStore(never, () => read(childId, test), () => null)
