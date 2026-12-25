// השטח של אזור: איפה עומדות הדמויות, מה חוסם ואיך מגיעים ממקום למקום.
// הכול מחושב מרשימת התחנות. אותם נתונים מציירים את המחסום (components/worlds/areaArt.ts) וחוסמים את ההליכה.
// x = לאורך הטיול (ימינה), y = לעומק (גדל כלפי מטה), ביחידות של העולם. נקודה = הרגליים של הדמות.

export type P = { x: number; y: number }
/** מחסום לכל רוחב הקרקע, עם מעבר אחד במרכז gap. kind = איזה מהמחסומים של המקום (Place.blocks) */
export type Barrier = { id: string; kind: number; x: number; gap: number }
/** step = המרחק בין דמות לדמות. נגזר מרוחב המסך (AreaScene), כדי שתמיד תהיה דמות אחת במסך */
export type Field = { length: number; top: number; bottom: number; step: number; barriers: Barrier[]; portal: P }

/** חצי הרוחב של המחסום וחצי הגובה של המעבר */
export const HALF = 34, GAP = 36
/** עד כמה מתקרבים לדמות שעומדת במעבר סגור: משמאל, ומימין (מגיעים לשם רק בקפיצה מהכרטיס) */
const GUARD = 88, BEHIND = 76
const OUT = HALF + 8
const EDGE = 40

/** גובה המעבר ברצועה (0 למעלה, 1 למטה): מתחלף, כדי שיטיילו גם למעלה ולמטה */
const GAPS = [.6, .28, .74, .36, .7, .3, .56, .76, .32, .64, .26]

/** @param turn מספר האזור: איזה מחסום ראשון. kinds = כמה סוגי מחסומים יש במקום */
export function layout(ids: string[], top: number, bottom: number, turn: number, kinds: number, step: number): Field {
  const at = (k: number) => top + (bottom - top) * k, start = Math.max(300, step * .5), last = start + (ids.length - 1) * step, end = Math.max(380, step * .7)
  return {
    top, bottom, step, length: last + end,
    barriers: ids.map((id, i) => ({ id, kind: (i + turn) % kinds, x: start + i * step, gap: at(GAPS[i % GAPS.length]) })),
    portal: { x: last + end - 130, y: at(.5) },
  }
}

/** השביל בקטע i, מהמעבר הקודם עד מעבר i (הקטע האחרון נגמר בפורטל), כנקודות צפופות */
export function roadOf(f: Field, i: number): P[] {
  const stop = (n: number): P => n < 0 ? { x: -60, y: f.barriers[0].gap } : n < f.barriers.length ? { x: f.barriers[n].x, y: f.barriers[n].gap } : f.portal
  const a = stop(i - 1), b = stop(i), m = (b.x - a.x) / 2, n = Math.ceil((b.x - a.x) / 12)
  return Array.from({ length: n + 1 }, (_, j) => {
    const t = j / n, u = 1 - t
    return { x: u ** 3 * a.x + 3 * u * u * t * (a.x + m) + 3 * u * t * t * (b.x - m) + t ** 3 * b.x, y: (u ** 3 + 3 * u * u * t) * a.y + (3 * u * t * t + t ** 3) * b.y }
  })
}

/** מרחב סביב מחסום שלא נמתח כשהמסך משתנה */
const HOLD = 150
/** אותו מקום בשטח אחר (גודל המסך השתנה): ליד דמות נשארים באותו מרחק ממנה, ובדרך באותו חלק של הדרך */
export function carry(a: Field, b: Field, p: P): P {
  const i = Math.max(0, Math.min(a.barriers.length - 1, Math.round((p.x - a.barriers[0].x) / a.step))), d = p.x - a.barriers[i].x, far = Math.abs(d) - HOLD
  return {
    x: b.barriers[i].x + (far <= 0 ? d : Math.sign(d) * (HOLD + far * (b.step / 2 - HOLD) / (a.step / 2 - HOLD))),
    y: b.top + (b.bottom - b.top) * (p.y - a.top) / (a.bottom - a.top),
  }
}

const inGap = (b: Barrier, y: number) => Math.abs(y - b.gap) < GAP

/** המחסום תופס את הנקודה הזאת? */
function blocks(b: Barrier, open: boolean, p: P): boolean {
  const dx = p.x - b.x, gap = inGap(b, p.y)
  return open ? Math.abs(dx) < HALF && !gap : dx > -(gap ? GUARD : HALF) && dx < (gap ? BEHIND : HALF)
}

/** אפשר לעמוד כאן? open = המעברים שנפתחו */
export function free(f: Field, open: ReadonlySet<string>, p: P): boolean {
  if (p.x < EDGE || p.x > f.length - EDGE || p.y < f.top || p.y > f.bottom) return false
  return !f.barriers.some(b => blocks(b, open.has(b.id), p))
}

/** גובה הרצועה השתנה (מסך מלא, סיבוב הטלפון), והמקום הישן אולי בתוך מחסום: המקום הפנוי הקרוב, באותו צד */
export function settle(f: Field, open: ReadonlySet<string>, from: P): P {
  const p = { x: Math.max(EDGE, Math.min(f.length - EDGE, from.x)), y: Math.max(f.top, Math.min(f.bottom, from.y)) }
  const b = f.barriers.find(b => blocks(b, open.has(b.id), p))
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
export const guardAt = (f: Field, b: Barrier, open: boolean): P => open ? { x: b.x - 84, y: Math.max(f.top, b.gap - 104) } : { x: b.x - 6, y: b.gap }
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

/** הדרך אל נקודה, דרך המעברים. blocked = המחסום הסגור שעצר, משני הכיוונים: הדרך נגמרת מול הדמות שלו */
export function route(f: Field, open: ReadonlySet<string>, from: P, target: P): { path: P[]; blocked?: Barrier } {
  const to = { x: Math.max(EDGE, Math.min(f.length - EDGE, target.x)), y: Math.max(f.top, Math.min(f.bottom, target.y)) }
  for (const b of f.barriers) if (blocks(b, open.has(b.id), to)) {
    if (open.has(b.id)) to.x = b.x + (to.x < b.x ? -OUT : OUT)
    else to.x = to.x < b.x ? b.x - GUARD - 2 : b.x + BEHIND + 2
  }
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
