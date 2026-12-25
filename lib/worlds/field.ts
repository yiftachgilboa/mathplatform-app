// השטח של אזור: איפה עומדות הדמויות, מה חוסם ואיך מגיעים ממקום למקום.
// הכול מחושב מרשימת התחנות. אותם נתונים מציירים את המחסום (components/worlds/areaArt.ts) וחוסמים את ההליכה.
// x = לאורך הטיול (ימינה), y = לעומק (גדל כלפי מטה), ביחידות של העולם. נקודה = הרגליים של הדמות.

import type { Slot } from '@/lib/shop/config'
import { along, lengthOf, smooth, trail } from './trail'

export type P = { x: number; y: number }
/** מחסום לכל רוחב הקרקע, עם מעבר אחד במרכז gap. kind = איזה מהמחסומים של המקום (Place.blocks) */
export type Barrier = { id: string; kind: number; x: number; gap: number }
/** מגרש ליד השביל בקטע stretch. x, y = אמצע הקיר הקדמי, על הקרקע. door = איפה עומדים מול הדלת. box = מה שאי אפשר לעבור דרכו */
export type Site = { id: string; stretch: number; x: number; y: number; door: P; path: P[]; box: { x0: number; x1: number; y0: number; y1: number } }
/** בית שהוא חנות של סוג לבוש אחד (ה12) */
export type House = Site & { slot: Slot }
/** roads = השביל, קטע אחרי קטע: מהמעבר הקודם עד מעבר i, והאחרון עד הפורטל. lengths = האורך של כל קטע. step = המרחק בין דמות לדמות. נגזר מרוחב המסך (AreaScene), כדי שתמיד תהיה דמות אחת במסך */
export type Field = { length: number; top: number; bottom: number; step: number; barriers: Barrier[]; portal: P; roads: P[][]; lengths: number[]; houses: House[]; /** מגרש פנוי בכל קטע, שמור למקדש (ה13) */ plots: Site[]; /** המקדש, כשהוא עומד */ temple?: Site }

/** חצי הרוחב של המחסום וחצי הגובה של המעבר */
export const HALF = 34, GAP = 36
/** עד כמה מתקרבים לדמות שעומדת במעבר סגור: משמאל, ומימין (מגיעים לשם רק בקפיצה מהכרטיס) */
const GUARD = 88, BEHIND = 76
const OUT = HALF + 8
const EDGE = 40

/** כמה השביל ישר לפני דמות ואחריה: שם היא עומדת, גם כשהמעבר פתוח */
const BEFORE = 200, AFTER = 150
/** הגובה הכי גבוה של מעבר, מתחת לקצה הרצועה: שם עומדת הדמות אחרי שזזה (guardAt). והמרחק מהקצה התחתון */
const ABOVE = 134, UNDER = 46
/** כמה הדמות עולה כשהיא זזה הצידה: יותר מגובה הילד, כדי שלא יעמוד עליה אחרי קרב (ה16) */
const ASIDE = 132

/** @param turn מספר האזור: צורת השביל, ואיזה מחסום ראשון. kinds = כמה סוגי מחסומים יש במקום */
export function layout(ids: string[], top: number, bottom: number, turn: number, kinds: number, step: number): Field {
  const { heights, bends } = trail(ids.length, turn), at = (k: number) => top + ABOVE + (bottom - UNDER - top - ABOVE) * k
  const start = Math.max(560, step * .5), last = start + (ids.length - 1) * step, end = step * .85
  const barriers = ids.map((id, i) => ({ id, kind: (i + turn) % kinds, x: start + i * step, gap: at(heights[i]) })), portal = { x: last + end - 130, y: at(heights[ids.length]) }
  const roads = bends.map((list, i) => {
    const a = i ? { x: barriers[i - 1].x, y: barriers[i - 1].gap } : { x: -60, y: barriers[0].gap }, b = i < ids.length ? { x: barriers[i].x, y: barriers[i].gap } : portal
    // הכניסה לאזור: מגובה אחר, בירידה או בעלייה קצרה
    if (!i) { a.y = at(heights[0] > .5 ? heights[0] - .5 : heights[0] + .5); return smooth([a, { x: b.x * .1, y: a.y }, { x: b.x * .5, y: b.y }, b]) }
    const x0 = a.x + AFTER, x1 = b.x - (i < ids.length ? BEFORE : 90)
    return smooth([a, { x: x0, y: a.y, cut: 70 }, ...list.map(([t, k]) => ({ x: x0 + (x1 - x0) * t, y: Math.min(bottom - 24, at(k)) })), { x: x1, y: b.y, cut: 70 }, b])
  })
  return { top, bottom, step, length: last + end, barriers, portal, roads, lengths: roads.map(lengthOf), houses: [], plots: [] }
}

/** השביל בקטע i, כנקודות צפופות. הוא יכול לפנות גם אחורה, ולכן ה-x לא תמיד גדל */
export const roadOf = (f: Field, i: number): P[] => f.roads[i]
/** הקטע שהנקודה בו */
export const stretchAt = (f: Field, x: number) => { const i = f.barriers.findIndex(b => x < b.x); return i < 0 ? f.barriers.length : i }
/** הנקודה הקרובה ביותר על השביל, והמרחק אליה */
function nearest(road: P[], p: P) {
  let n = 0, d = Infinity
  road.forEach((q, i) => { const e = Math.hypot(q.x - p.x, q.y - p.y); if (e < d) { d = e; n = i } })
  return { n, d }
}
/** מקום על השביל לפני דמות i, במרחק far ממנה */
export function before(f: Field, i: number, far: number): P {
  const road = f.roads[i]
  let n = road.length - 1
  for (let gone = 0; n > 0 && gone < far && road[n - 1].x > EDGE; n--) gone += Math.hypot(road[n].x - road[n - 1].x, road[n].y - road[n - 1].y)
  return { ...road[n] }
}

/** מרחב סביב מחסום שלא נמתח כשהמסך משתנה */
const HOLD = 150
/** אותו מקום בשטח אחר (גודל המסך השתנה): ליד דמות או בית נשארים באותו מרחק ממנה, ובדרך באותו חלק של השביל ובאותו צד שלו */
export function carry(a: Field, b: Field, p: P): P {
  const near = a.barriers.findIndex(g => Math.abs(p.x - g.x) < HOLD)
  if (near >= 0) return { x: b.barriers[near].x + p.x - a.barriers[near].x, y: b.barriers[near].gap + p.y - a.barriers[near].gap }
  const home = solids(a).find(h => Math.hypot(p.x - h.door.x, p.y - h.door.y) < HOLD), same = solids(b).find(h => h.id === home?.id)
  if (home && same) return { x: same.x + p.x - home.x, y: Math.max(b.top, Math.min(b.bottom, same.y + p.y - home.y)) }
  const i = stretchAt(a, p.x), ra = a.roads[i], rb = b.roads[i], { n } = nearest(ra, p), k = (b.bottom - b.top) / (a.bottom - a.top)
  const q = rb[Math.round(n / (ra.length - 1) * (rb.length - 1))]
  const x0 = i ? b.barriers[i - 1].x + HOLD : EDGE, x1 = i < b.barriers.length ? b.barriers[i].x - HOLD : b.length - EDGE
  return { x: Math.max(x0, Math.min(x1, q.x + (p.x - ra[n].x) * k)), y: Math.max(b.top, Math.min(b.bottom, q.y + (p.y - ra[n].y) * k)) }
}

/** מה שעומד בדרך ואי אפשר לעבור דרכו */
export const solids = (f: Field): Site[] => (f.temple ? [...f.houses, f.temple] : f.houses)
const inHouse = ({ box }: Site, p: P) => p.x > box.x0 && p.x < box.x1 && p.y > box.y0 && p.y < box.y1
const inGap = (b: Barrier, y: number) => Math.abs(y - b.gap) < GAP

/** המחסום תופס את הנקודה הזאת? */
function blocks(b: Barrier, open: boolean, p: P): boolean {
  const dx = p.x - b.x, gap = inGap(b, p.y)
  return open ? Math.abs(dx) < HALF && !gap : dx > -(gap ? GUARD : HALF) && dx < (gap ? BEHIND : HALF)
}

/** אפשר לעמוד כאן? open = המעברים שנפתחו */
export function free(f: Field, open: ReadonlySet<string>, p: P): boolean {
  if (p.x < EDGE || p.x > f.length - EDGE || p.y < f.top || p.y > f.bottom) return false
  return !f.barriers.some(b => blocks(b, open.has(b.id), p)) && !solids(f).some(h => inHouse(h, p))
}

/** גובה הרצועה השתנה (מסך מלא, סיבוב הטלפון), והמקום הישן אולי בתוך מחסום: המקום הפנוי הקרוב, באותו צד */
export function settle(f: Field, open: ReadonlySet<string>, from: P): P {
  const p = { x: Math.max(EDGE, Math.min(f.length - EDGE, from.x)), y: Math.max(f.top, Math.min(f.bottom, from.y)) }
  const b = f.barriers.find(b => blocks(b, open.has(b.id), p)), home = solids(f).find(h => inHouse(h, p))
  if (home) return { ...home.door }
  if (!b) return p
  if (open.has(b.id)) return { x: p.x, y: b.gap + Math.sign(p.y - b.gap) * (GAP - 1) }
  return { x: p.x < b.x ? b.x - GUARD : b.x + BEHIND, y: p.y }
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

/** איפה הדמות עומדת: במעבר, וכשהוא פתוח לידו */
export const guardAt = (f: Field, b: Barrier, open: boolean): P => open ? { x: b.x - 84, y: Math.max(f.top, b.gap - ASIDE) } : { x: b.x - 6, y: b.gap }
/** איפה הילד עומד מולה. במעבר סגור: בצד שהוא בא ממנו */
export const meetAt = (f: Field, b: Barrier, open: boolean, from?: P): P => {
  const g = guardAt(f, b, open)
  return open ? { x: g.x - 82, y: g.y + 6 } : { x: from && from.x > b.x ? b.x + BEHIND + 2 : b.x - GUARD - 2, y: b.gap }
}

/** הצד של נקודה ביחס למחסום: 0 = בתוך המעבר */
const side = (b: Barrier, x: number) => (Math.abs(x - b.x) < HALF ? 0 : Math.sign(x - b.x))

/** צמוד לדמות שבמעבר סגור, ומשנים גובה מולה: קודם מתרחקים ממנה, כדי לא להיתקע בה */
function round(f: Field, b: Barrier, from: P, to: P): P[] {
  const { x } = meetAt(f, b, false, from), a = from.y - b.gap, z = to.y - b.gap
  const close = from.x > b.x ? Math.min(from.x, to.x) < x : Math.max(from.x, to.x) > x
  return close && (a * z < 0 || inGap(b, from.y) !== inGap(b, to.y)) ? [{ x, y: from.y }, { x, y: to.y }, to] : [to]
}

/** הדרך אל נקודה: דרך המעברים, ובין מעבר למעבר לאורך השביל כשהוא בכיוון. blocked = המחסום הסגור שעצר */
export function route(f: Field, open: ReadonlySet<string>, from: P, target: P): { path: P[]; blocked?: Barrier } {
  const { path, blocked } = legs(f, open, from, target)
  const whole = path.flatMap((to, i) => { const a = path[i - 1] ?? from; return along(f.roads[stretchAt(f, (a.x + to.x) / 2)], a, to) })
  return { blocked, path: whole.flatMap((to, i) => around(f, whole[i - 1] ?? from, to, solids(f))) }
}

/** הקו הישר עובר דרך הבית? */
function cuts({ box }: Site, a: P, b: P): boolean {
  let t0 = 0, t1 = 1
  for (const [p, d, lo, hi] of [[a.x, b.x - a.x, box.x0, box.x1], [a.y, b.y - a.y, box.y0, box.y1]]) {
    if (!d) { if (p <= lo || p >= hi) return false; continue }
    const u = (lo - p) / d, v = (hi - p) / d
    t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v))
  }
  return t1 - t0 > 1e-6
}
/** צעד בדרך שעובר דרך בית: עוקפים אותו דרך הפינות, מהצד הקצר. all = מה שעוד לא עקפנו */
function around(f: Field, a: P, b: P, all: Site[]): P[] {
  const h = all.find(h => cuts(h, a, b))
  if (!h) return [b]
  const { x0, x1, y0, y1 } = h.box, corners = [{ x: x0 - 2, y: y0 - 2 }, { x: x1 + 2, y: y0 - 2 }, { x: x1 + 2, y: y1 + 2 }, { x: x0 - 2, y: y1 + 2 }]
  let best = Infinity, way = [b]
  for (const first of [0, 1, 2, 3]) for (const dir of [1, 3]) for (const n of [1, 2, 3]) {
    const line = [a, ...Array.from({ length: n }, (_, k) => corners[(first + k * dir) % 4]), b], long = lengthOf(line)
    if (long < best && !line.some((p, i) => i && ((i <= n && (p.y < f.top || p.y > f.bottom)) || cuts(h, line[i - 1], p)))) { best = long; way = line.slice(1) }
  }
  const rest = all.filter(s => s !== h)
  return way.flatMap((p, i) => around(f, way[i - 1] ?? a, p, rest))
}

/** המעברים בדרך אל נקודה. blocked = המחסום הסגור שעצר, משני הכיוונים: הדרך נגמרת מול הדמות שלו */
function legs(f: Field, open: ReadonlySet<string>, from: P, target: P): { path: P[]; blocked?: Barrier } {
  const to = { x: Math.max(EDGE, Math.min(f.length - EDGE, target.x)), y: Math.max(f.top, Math.min(f.bottom, target.y)) }
  for (const b of f.barriers) if (blocks(b, open.has(b.id), to)) {
    if (open.has(b.id)) to.x = b.x + (to.x < b.x ? -OUT : OUT)
    else to.x = to.x < b.x ? b.x - GUARD - 2 : b.x + BEHIND + 2
  }
  for (const h of solids(f)) if (inHouse(h, to)) to.y = h.box.y1 + 1
  const dir = Math.sign(to.x - from.x), path: P[] = []
  for (const b of dir < 0 ? [...f.barriers].reverse() : f.barriers) {
    const a = side(b, from.x), z = side(b, to.x)
    if (a === z || a === dir || z === -dir) continue
    if (!open.has(b.id)) {
      return { path: [...path, ...round(f, b, path.at(-1) ?? from, meetAt(f, b, false, from))], blocked: b }
    }
    if (a) path.push({ x: b.x - dir * OUT, y: b.gap })
    if (z) path.push({ x: b.x + dir * OUT, y: b.gap })
  }
  const last = path.at(-1) ?? from
  const near = f.barriers.find(b => !open.has(b.id) && round(f, b, last, to).length > 1)
  path.push(...(near ? round(f, near, last, to) : [to]))
  return { path }
}
