// השטח של אזור: איפה עומדות הדמויות, מה חוסם ואיך מגיעים ממקום למקום.
// הכול מחושב מרשימת התחנות. אותם נתונים מציירים את המחסום (components/worlds/areaArt.ts) וחוסמים את ההליכה.
// x = לאורך הטיול (ימינה), y = לעומק (גדל כלפי מטה), ביחידות של העולם. נקודה = הרגליים של הדמות.

import type { Slot } from '@/lib/shop/config'
import type { Spot } from './land'
import { along, lengthOf, smooth, trail } from './trail'

export type P = { x: number; y: number }
/** מחסום לכל רוחב הקרקע, עם מעבר אחד במרכז gap. kind = איזה מהמחסומים של המקום (Place.blocks) */
export type Barrier = { id: string; kind: number; x: number; gap: number }
/** מלבן על הקרקע שאי אפשר לעבור דרכו */
export type Box = { x0: number; x1: number; y0: number; y1: number }
/** מגרש ליד השביל בקטע stretch. x, y = אמצע הקיר הקדמי, על הקרקע. door = איפה עומדים מול הדלת. box = מה שאי אפשר לעבור דרכו */
export type Site = { id: string; stretch: number; x: number; y: number; door: P; path: P[]; box: Box; /** הגובה של המקדש במגרש הזה */ tall?: number }
/** בית שהוא חנות של סוג לבוש אחד (ה12) */
export type House = Site & { slot: Slot }
/** roads = השביל, קטע אחרי קטע: מהמעבר הקודם עד מעבר i, והאחרון עד הפורטל. lengths = האורך של כל קטע. step = המרחק בין דמות לדמות. נגזר מרוחב המסך (AreaScene), כדי שתמיד תהיה דמות אחת במסך */
export type Field = { length: number; top: number; bottom: number; step: number; barriers: Barrier[]; portal: P; roads: P[][]; lengths: number[]; houses: House[]; /** מגרש פנוי בכל קטע, שמור למקדש (ה13) */ plots: Site[]; /** המקדש, כשהוא עומד */ temple?: Site; /** מה שעומד בכל קטע (openLand), ומתוכו מה שחוסם: עצים וציוני דרך (ה17) */ land: Spot[][]; trees: Box[][] }

/** חצי הרוחב של המחסום וחצי הגובה של המעבר */
export const HALF = 34, GAP = 36
/** כמה הדמות עומדת משמאל למעבר סגור: צעד אחד, כדי שהקיר לא יסתיר אותה (ה18) */
const FRONT = 44
/** עד כמה מתקרבים למעבר סגור: משמאל, עד הדמות, ומימין (מגיעים לשם רק בקפיצה מהכרטיס) */
const GUARD = 126, BEHIND = 76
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
  return { top, bottom, step, length: last + end, barriers, portal, roads, lengths: roads.map(lengthOf), houses: [], plots: [], land: [], trees: [] }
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
const inBox = (box: Box, p: P) => p.x > box.x0 && p.x < box.x1 && p.y > box.y0 && p.y < box.y1
const inHouse = ({ box }: Site, p: P) => inBox(box, p)
/** העץ או ציון הדרך שתופס את הנקודה */
const treeAt = (f: Field, p: P) => f.trees[stretchAt(f, p.x)]?.find(t => inBox(t, p))
const inGap = (b: Barrier, y: number) => Math.abs(y - b.gap) < GAP

/** המחסום תופס את הנקודה הזאת? */
function blocks(b: Barrier, open: boolean, p: P): boolean {
  const dx = p.x - b.x, gap = inGap(b, p.y)
  return open ? Math.abs(dx) < HALF && !gap : dx > -(gap ? GUARD : HALF) && dx < (gap ? BEHIND : HALF)
}

/** אפשר לעמוד כאן? open = המעברים שנפתחו */
export function free(f: Field, open: ReadonlySet<string>, p: P): boolean {
  if (p.x < EDGE || p.x > f.length - EDGE || p.y < f.top || p.y > f.bottom) return false
  const i = stretchAt(f, p.x)
  return ![f.barriers[i - 1], f.barriers[i]].some(b => b && blocks(b, open.has(b.id), p)) && !solids(f).some(h => inHouse(h, p)) && !treeAt(f, p)
}
/** פנוי, ולא רווח קטן שסגור מכל הצדדים בין עצים: מתפשטים ממנו, ומספיק שמגיעים ל-ROOMY נקודות. פתח צר נחשב סגור */
const ROOMY = 320
function roomy(f: Field, open: ReadonlySet<string>, p: P): boolean {
  if (!free(f, open, p)) return false
  const S = 12, C = 12, seen = new Set([0]), todo: [number, number][] = [[0, 0]]
  for (let n = 0; n < todo.length && todo.length < ROOMY; n++) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const i = todo[n][0] + di, j = todo[n][1] + dj, key = i * 4096 + j, x = p.x + i * S, y = p.y + j * S
    if (seen.has(key) || !free(f, open, { x, y })) continue
    if (Math.abs(i) + Math.abs(j) > 2 && [[C, C], [C, -C], [-C, C], [-C, -C]].some(([a, b]) => treeAt(f, { x: x + a, y: y + b }))) continue
    seen.add(key); todo.push([i, j])
  }
  return todo.length >= ROOMY
}
/** המקום הקרוב שאפשר לעמוד בו וגם לצאת ממנו */
function freeNear(f: Field, open: ReadonlySet<string>, p: P): P {
  if (roomy(f, open, p)) return p
  for (let r = 6; r < 400; r += 6) for (let n = 0; n < 16; n++) {
    const q = { x: p.x + Math.cos(n * Math.PI / 8) * r, y: p.y + Math.sin(n * Math.PI / 8) * r }
    if (roomy(f, open, q)) return q
  }
  return p
}

/** גובה הרצועה השתנה (מסך מלא, סיבוב הטלפון), והמקום הישן אולי בתוך מחסום: המקום הפנוי הקרוב, באותו צד */
export function settle(f: Field, open: ReadonlySet<string>, from: P): P {
  const p = { x: Math.max(EDGE, Math.min(f.length - EDGE, from.x)), y: Math.max(f.top, Math.min(f.bottom, from.y)) }
  const b = f.barriers.find(b => blocks(b, open.has(b.id), p)), home = solids(f).find(h => inHouse(h, p))
  if (home) return { ...home.door }
  if (!b) return freeNear(f, open, p)
  if (open.has(b.id)) return { x: p.x, y: b.gap + Math.sign(p.y - b.gap) * (GAP - 1) }
  return { x: p.x < b.x ? b.x - GUARD : b.x + BEHIND, y: p.y }
}

/** צעד. כשהוא חסום: כל ציר לבד, כדי להחליק לאורך מחסום ולא להיתקע בו. צעד ארוך מתחלק, כדי לא לדלג מעל מחסום */
export function walk(f: Field, open: ReadonlySet<string>, from: P, dx: number, dy: number): P {
  const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8), p = { ...from }
  for (let i = 0; i < n; i++) {
    if (free(f, open, { x: p.x + dx / n, y: p.y + dy / n })) { p.x += dx / n; p.y += dy / n; continue }
    if (free(f, open, { x: p.x + dx / n, y: p.y })) p.x += dx / n
    if (free(f, open, { x: p.x, y: p.y + dy / n })) p.y += dy / n
  }
  return p
}

/** צעד בחצים: מי שנתקל ישר בעץ, או בבית מהצד ומאחור, גולש לצד הקצר שלו וממשיך. side = הצד שכבר בחר, 0 = עוד לא נתקל */
export function stroll(f: Field, open: ReadonlySet<string>, from: P, dx: number, dy: number, side: number): { p: P; side: number } {
  const p = walk(f, open, from, dx, dy), step = Math.hypot(dx, dy)
  if (!step || Math.hypot(p.x - from.x, p.y - from.y) > step * .2) return { p, side: 0 }
  const at = { x: from.x + dx / step * 9, y: from.y + dy / step * 9 }, t = treeAt(f, at) ?? (dy < -step * .1 ? undefined : solids(f).find(h => inHouse(h, at))?.box), across = Math.abs(dx) > Math.abs(dy)
  if (!t) return { p, side: 0 }
  // צד שאין בו מקום (קצה השטח) לא נבחר
  const near = (across ? Math.sign(from.y - (t.y0 + t.y1) / 2) : Math.sign(from.x - (t.x0 + t.x1) / 2)) || 1, way = side || (across && t.y0 <= f.top ? 1 : across && t.y1 >= f.bottom ? -1 : near)
  return { p: walk(f, open, from, across ? 0 : way * step, across ? way * step : 0), side: way }
}

/** איפה הדמות עומדת: צעד לפני המעבר, וכשהוא פתוח לידו */
export const guardAt = (f: Field, b: Barrier, open: boolean): P => open ? { x: b.x - 84, y: Math.max(f.top, b.gap - ASIDE) } : { x: b.x - FRONT, y: b.gap }
/** הילד נוגע בדמות שעומדת ב-at. במעבר סגור היא חוסמת, ולכן נגיעה = להגיע עד הגבול שלה */
export const touches = (b: Barrier, open: boolean, at: P, p: P): boolean => open ? Math.hypot(p.x - at.x, p.y - at.y) < 48
  : p.x > b.x - GUARD - 16 && p.x < b.x + BEHIND + 16 && Math.abs(p.y - b.gap) < GAP + 14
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
  const whole = path.flatMap((to, i) => { const a = path[i - 1] ?? from; return along(f.roads[stretchAt(f, (a.x + to.x) / 2)], a, to).map(p => ({ x: Math.max(EDGE, p.x), y: p.y })) })
  // מה שעומד בדרך: עוקפים, ונשארים על הדרך בשאר
  const out: P[] = []
  for (const to of whole) {
    const a = out.at(-1) ?? from
    if (to !== whole.at(-1) && !free(f, open, to)) continue   // נקודה של השביל שנמצאת מתחת לדמות שבמעבר סגור
    if (!cut(f, a, to)) { out.push(to); continue }
    const way = detour(f, open, a, to)
    out.push(...way.path)
    if (!way.there) break
  }
  return { blocked, path: out }
}

/** הקו הישר עובר דרך המלבן? */
function cuts(box: Box, a: P, b: P): boolean {
  let t0 = 0, t1 = 1
  for (const [p, d, lo, hi] of [[a.x, b.x - a.x, box.x0, box.x1], [a.y, b.y - a.y, box.y0, box.y1]]) {
    if (!d) { if (p <= lo || p >= hi) return false; continue }
    const u = (lo - p) / d, v = (hi - p) / d
    t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v))
  }
  return t1 - t0 > 1e-6
}
/** הקו הישר עובר דרך בית, מקדש או עץ? */
function cut(f: Field, a: P, b: P): boolean {
  if (solids(f).some(h => cuts(h.box, a, b))) return true
  for (let i = stretchAt(f, Math.min(a.x, b.x)), n = stretchAt(f, Math.max(a.x, b.x)); i <= n; i++) if (f.trees[i]?.some(t => cuts(t, a, b))) return true
  return false
}

/** עקיפה מ-a אל b: הדרך הקצרה ביותר שעוברת בפינות של מה שעומד בדרך (A*). there = הגיע. אם אי אפשר: עד הפינה הכי קרובה */
function detour(f: Field, open: ReadonlySet<string>, a: P, b: P): { path: P[]; there: boolean } {
  type Node = { p: P; gone: number; prev?: Node; done?: boolean }
  const far = (p: P, q: P) => Math.hypot(p.x - q.x, p.y - q.y), x0 = Math.min(a.x, b.x) - 900, x1 = Math.max(a.x, b.x) + 900
  const boxes = [...solids(f).map(h => h.box), ...f.trees.slice(stretchAt(f, x0), stretchAt(f, x1) + 1).flat()].filter(t => t.x1 > x0 && t.x0 < x1)
  /** רואים מ-p את q: בלי עצים ובתים ובלי מחסום */
  const clear = (p: P, q: P) => {
    if (boxes.some(t => cuts(t, p, q))) return false
    const n = Math.ceil(far(p, q) / 8), near = f.barriers.filter(g => g.x > Math.min(p.x, q.x) - 100 && g.x < Math.max(p.x, q.x) + 100)
    for (let k = 1; near.length && k < n; k++) { const m = { x: p.x + (q.x - p.x) * k / n, y: p.y + (q.y - p.y) * k / n }; if (near.some(g => blocks(g, open.has(g.id), m))) return false }
    return true
  }
  const OFF = .5, goal: Node = { p: b, gone: Infinity }, first: Node = { p: a, gone: 0 }
  const nodes = [first, goal, ...boxes.flatMap(t => [t.x0 - OFF, t.x1 + OFF].flatMap(x => [t.y0 - OFF, t.y1 + OFF].map(y => ({ x, y })))).filter(p => free(f, open, p)).map((p): Node => ({ p, gone: Infinity }))]
  let best = first
  for (;;) {
    let n: Node | null = null
    for (const m of nodes) if (!m.done && m.gone < Infinity && (!n || m.gone + far(m.p, b) < n.gone + far(n.p, b))) n = m
    if (!n) break
    n.done = true
    if (far(n.p, b) < far(best.p, b)) best = n
    if (n === goal) break
    for (const m of nodes) { const gone = n.gone + far(n.p, m.p); if (!m.done && gone < m.gone && clear(n.p, m.p)) { m.gone = gone; m.prev = n } }
  }
  const path: P[] = []
  for (let n: Node | undefined = best; n && n !== first; n = n.prev) path.unshift(n.p)
  return { path, there: best === goal }
}

/** המעברים בדרך אל נקודה. blocked = המחסום הסגור שעצר, משני הכיוונים: הדרך נגמרת מול הדמות שלו */
function legs(f: Field, open: ReadonlySet<string>, from: P, target: P): { path: P[]; blocked?: Barrier } {
  const to = { x: Math.max(EDGE, Math.min(f.length - EDGE, target.x)), y: Math.max(f.top, Math.min(f.bottom, target.y)) }
  for (const b of f.barriers) if (blocks(b, open.has(b.id), to)) {
    if (open.has(b.id)) to.x = b.x + (to.x < b.x ? -OUT : OUT)
    else to.x = to.x < b.x ? b.x - GUARD - 2 : b.x + BEHIND + 2
  }
  for (const h of solids(f)) if (inHouse(h, to)) to.y = h.box.y1 + 1
  Object.assign(to, freeNear(f, open, to))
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
