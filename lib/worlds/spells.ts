// הקסמים של הילד בעולמות (ה14): מתחילים מקסם אחד, וכל ביקור במקדש מוסיף. קסם הוא מראה בלבד, ולא משנה כוכבים, מטבעות או שאלות.
// בלי React, כי גם השרת קורא מכאן. השמירה במכשיר והשליחה לשרת: mySpells.ts.
// הסדר והשמות: content/worlds/magic.json. איך כל קסם נראה: public/practices/kidodo-spells.js.
import magic from '@/content/worlds/magic.json'

export const SPELLS: { id: string; name: string }[] = magic.spells
export const BASIC = SPELLS[0].id
export const spellName = (id: string) => SPELLS.find(s => s.id === id)?.name ?? ''
const real = (id: unknown): id is string => SPELLS.some(s => s.id === id)

/** known = לפי הסדר שנלמדו. gold = אלה שהפכו לזהב. first = הקסם שפותח את הקרב: האחרון שנבחר במקדש */
export type Spells = { known: string[]; gold: string[]; first: string }
/**
 * מה הקוסם מציע. new = קסם חדש. כשכולם נלמדו: gold = קסם מוכר שהופך לזהב.
 * וכשכולם מזהב: first = מי יפתח את הקרב הבא. כך הביקור אף פעם לא ריק
 */
export type Lesson = 'new' | 'gold' | 'first'

/** מה שנשמר, רק עם קסמים שקיימים, ותמיד עם קסם הבסיס */
export function cleanSpells(p: Partial<Record<keyof Spells, unknown>> | null): Spells {
  const list = (v: unknown) => [...new Set(Array.isArray(v) ? v.filter(real) : [])]
  const known = [...new Set([BASIC, ...list(p?.known)])], gold = list(p?.gold).filter(id => known.includes(id))
  return { known, gold, first: known.find(id => id === p?.first) ?? known[known.length - 1] }
}
export function parseSpells(raw: string): Spells {
  try { return cleanSpells(JSON.parse(raw || 'null')) } catch { return cleanSpells(null) }
}

/** מה שהילד לא בחר מוצע שוב בביקור הבא, לפני קסמים חדשים */
export function lessonFor({ known, gold, first }: Spells): { kind: Lesson; ids: string[] } {
  const all = SPELLS.map(s => s.id), fresh = all.filter(id => !known.includes(id)), plain = known.filter(id => !gold.includes(id))
  if (fresh.length) return { kind: 'new', ids: fresh.slice(0, magic.offer) }
  if (plain.length) return { kind: 'gold', ids: plain.slice(0, magic.offer) }
  const at = all.indexOf(first)
  return { kind: 'first', ids: [...all.slice(at + 1), ...all.slice(0, at)].slice(0, magic.offer) }
}
export const afterLesson = (s: Spells, kind: Lesson, id: string): Spells => cleanSpells({
  known: kind === 'new' ? [...s.known, id] : s.known, gold: kind === 'gold' ? [...s.gold, id] : s.gold, first: id,
})
/** לכתובת של הקרב: הקסם הראשון ברשימה פותח אותו */
export const spellQuery = ({ known, gold, first }: Spells) => ({ spells: [first, ...known.filter(id => id !== first)].join(), gold: gold.join() })

/** מה שהדפדפן שלח לשרת, ״storm״ או ״gold:storm״: רק קסמים שקיימים */
export const cleanLearned = (list: unknown): string[] => [...new Set(Array.isArray(list) ? list.filter(v => typeof v === 'string' && real(v.replace(/^gold:/, ''))) : [])]
