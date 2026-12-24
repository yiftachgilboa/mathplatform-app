// השטח של אזור: איפה עומדות הדמויות, מה חוסם ואיך מגיעים ממקום למקום.
// הכול מחושב מרשימת התחנות. אותם נתונים מציירים את המחסום (components/worlds/areaArt.ts) וחוסמים את ההליכה.
// x = לאורך הטיול (ימינה), y = לעומק (גדל כלפי מטה), ביחידות של העולם. נקודה = הרגליים של הדמות.

import type { Level } from './content'

export type P = { x: number; y: number }
export type BarrierKind = 'rocks' | 'river' | 'fence' | 'thicket'
/** מחסום לכל רוחב הקרקע, עם מעבר אחד במרכז gap */
export type Barrier = { id: string; kind: BarrierKind; x: number; gap: number }
export type Field = { length: number; top: number; bottom: number; barriers: Barrier[]; portal: P }

/** המרחק בין מעבר למעבר */
export const STEP = 440
const START = 446, END = 380
/** חצי הרוחב של המחסום וחצי הגובה של המעבר: שלושה בוסים זה ליד זה */
export const HALF = 34, GAP = 58
/** איפה כל בוס עומד ביחס למעבר: באלכסון, הקטן קרוב אלינו והגדול מאחור, ולכן רואים את שלושתם. ובמעבר פתוח: בשורה לידו */
const CLOSED: Record<Level, P> = { 1: { x: -160, y: 36 }, 2: { x: -88, y: 4 }, 3: { x: 0, y: -30 } }
const ASIDE: Record<Level, number> = { 1: -254, 2: -166, 3: -76 }
/** עד כמה מתקרבים לבוסים שסוגרים את המעבר */
const GUARD = 238
const OUT = HALF + 8
const EDGE = 40

const KINDS: BarrierKind[] = ['rocks', 'river', 'fence', 'thicket']
/** גובה המעבר ברצועה (0 למעלה, 1 למטה): מתחלף, כדי שיטיילו גם למעלה ולמטה */
const GAPS = [.6, .28, .74, .36, .7, .3, .56, .76, .32, .64, .26]

/** @param turn מספר האזור: איזה מחסום ראשון */
export function layout(ids: string[], top: number, bottom: number, turn = 0): Field {
  const at = (k: number) => Math.max(top + GAP, Math.min(bottom - GAP, top + (bottom - top) * k))
  return {
    top, bottom, length: START + (ids.length - 1) * STEP + END,
    barriers: ids.map((id, i) => ({ id, kind: KINDS[(i + turn) % KINDS.length], x: START + i * STEP, gap: at(GAPS[i % GAPS.length]) })),
    portal: { x: START + (ids.length - 1) * STEP + END - 130, y: (top + bottom) / 2 },
  }
}

const inGap = (b: Barrier, y: number) => Math.abs(y - b.gap) < GAP

/** אפשר לעמוד כאן? open = המעברים שנפתחו */
export function free(f: Field, open: ReadonlySet<string>, p: P): boolean {
  if (p.x < EDGE || p.x > f.length - EDGE || p.y < f.top || p.y > f.bottom) return false
  return f.barriers.every(b => open.has(b.id)
    ? Math.abs(p.x - b.x) >= HALF || inGap(b, p.y)
    : p.x <= b.x - (inGap(b, p.y) ? GUARD : HALF) || p.x >= b.x + HALF)
}

/** צעד: כל ציר לבד, כדי להחליק לאורך מחסום ולא להיתקע בו. צעד ארוך מתחלק, כדי לא לדלג מעל מחסום */
export function walk(f: Field, open: ReadonlySet<string>, from: P, dx: number, dy: number): P {
  const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8), p = { ...from }
  for (let i = 0; i < n; i++) {
    if (free(f, open, { x: p.x + dx / n, y: p.y })) p.x += dx / n
    if (free(f, open, { x: p.x, y: p.y + dy / n })) p.y += dy / n
  }
  return p
}

/** איפה כל בוס עומד: במעבר, וכשהוא פתוח לידו */
export const guardAt = (f: Field, b: Barrier, open: boolean, level: Level): P =>
  open ? { x: b.x + ASIDE[level], y: Math.max(f.top, b.gap - GAP - 34) } : { x: b.x + CLOSED[level].x, y: b.gap + CLOSED[level].y }
/** איפה הילד עומד מולם: לפני שלושתם, ובמעבר פתוח ליד הבוס שבחר */
export const meetAt = (f: Field, b: Barrier, open: boolean, level: Level): P => {
  const g = guardAt(f, b, open, level)
  return open ? { x: g.x - 48, y: g.y + 44 } : { x: b.x - GUARD - 2, y: b.gap }
}
/** השלט של התחנה: לפני הבוסים, מעל הדרך. במעבר פתוח הבוסים זזים אליו, אז הוא רחוק יותר */
export const signAt = (b: Barrier, open: boolean): P => ({ x: b.x - (open ? 358 : 302), y: b.gap - GAP - 14 })

/** הצד של נקודה ביחס למחסום: 0 = בתוך המעבר */
const side = (b: Barrier, x: number) => (Math.abs(x - b.x) < HALF ? 0 : Math.sign(x - b.x))

/** הדרך אל נקודה, דרך המעברים. blocked = המחסום הסגור שעצר: הדרך נגמרת מול הבוסים שלו */
export function route(f: Field, open: ReadonlySet<string>, from: P, target: P): { path: P[]; blocked?: Barrier } {
  const to = { x: Math.max(EDGE, Math.min(f.length - EDGE, target.x)), y: Math.max(f.top, Math.min(f.bottom, target.y)) }
  for (const b of f.barriers) {
    const near = open.has(b.id) ? OUT : GUARD + 2
    if (!free(f, open, to) && Math.abs(to.x - b.x) < near) to.x = to.x < b.x ? b.x - near : b.x + OUT
  }
  const dir = Math.sign(to.x - from.x), path: P[] = []
  for (const b of dir < 0 ? [...f.barriers].reverse() : f.barriers) {
    const a = side(b, from.x), z = side(b, to.x)
    if (a === z || a === dir || z === -dir) continue
    if (!open.has(b.id)) {
      if (dir < 0) continue
      path.push(meetAt(f, b, false, 1))
      return { path, blocked: b }
    }
    if (a) path.push({ x: b.x - dir * OUT, y: b.gap })
    if (z) path.push({ x: b.x + dir * OUT, y: b.gap })
  }
  // צמוד לבוסים שבמעבר סגור, מצד אחד שלהם לצד השני: מקיפים אותם
  const last = path.at(-1) ?? from, x = (b: Barrier) => b.x - GUARD - 2
  const round = f.barriers.find(b => !open.has(b.id) && Math.max(last.x, to.x) > x(b) && Math.min(last.x, to.x) < b.x && (last.y - b.gap) * (to.y - b.gap) < 0)
  if (round) path.push({ x: x(round), y: last.y }, { x: x(round), y: to.y })
  path.push(to)
  return { path }
}
