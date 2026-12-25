// מד הקסם (ה13): כל שאלה שנפתרה ממלאת אותו, וכשהוא מלא מופיע המקדש. שייך לילד ולא לאזור, ונשמר במכשיר.
// הכלל: כשהמד מלא הוא מחכה, ומה שנפתר עד הביקור במקדש לא נצבר. כשלומדים קסם במקדש (ה14, spells.ts) מתחילים מאפס.
import { useCallback, useSyncExternalStore } from 'react'
import magic from '@/content/worlds/magic.json'

/** כמה שאלות ממלאות את המד: המספר ב-content/worlds/magic.json */
export const FILL = magic.fill

const keyOf = (childId: string) => `kidodo-magic:${childId}`
const read = (childId: string) => Math.min(FILL, Number(localStorage.getItem(keyOf(childId))) || 0)
const listeners = new Set<() => void>()
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
function write(childId: string, n: number) {
  if (n) localStorage.setItem(keyOf(childId), String(n))
  else localStorage.removeItem(keyOf(childId))
  listeners.forEach(fn => fn())
}
export const forgetMagic = (childId: string) => localStorage.removeItem(keyOf(childId))

export function useMagic(childId: string) {
  return {
    /** כמה שאלות כבר במד, מ-0 עד FILL */
    magic: useSyncExternalStore(subscribe, () => read(childId), () => 0),
    /** שאלה נפתרה, בכל ניסיון */
    onSolved: useCallback(() => write(childId, Math.min(FILL, read(childId) + 1)), [childId]),
    /** הילד בחר קסם במקדש, והביקור נוצל */
    onVisited: useCallback(() => write(childId, 0), [childId]),
  }
}
