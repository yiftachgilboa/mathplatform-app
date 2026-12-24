// השטח של אזור: איפה עומדות הדמויות, מה חוסם ואיך מגיעים ממקום למקום.
// הכול מחושב מרשימת התחנות. אותם נתונים מציירים את המחסום (components/worlds/areaArt.ts) וחוסמים את ההליכה.
// x = לאורך הטיול (ימינה), y = לעומק (גדל כלפי מטה), ביחידות של העולם. נקודה = הרגליים של הדמות.

export type P = { x: number; y: number }
export type BarrierKind = 'rocks' | 'river' | 'fence' | 'thicket'
/** מחסום לכל רוחב הקרקע, עם מעבר אחד במרכז gap */
export type Barrier = { id: string; kind: BarrierKind; x: number; gap: number }
export type Field = { length: number; top: number; bottom: number; barriers: Barrier[]; portal: P }

/** המרחק בין דמות לדמות */
export const STEP = 340
const START = 300, END = 380
/** חצי הרוחב של המחסום וחצי הגובה של המעבר */
export const HALF = 34, GAP = 36
/** עד כמה מתקרבים לדמות שעומדת במעבר סגור */
const GUARD = 88
const OUT = HALF + 8
const EDGE = 40

const KINDS: BarrierKind[] = ['rocks', 'river', 'fence', 'thicket']
/** גובה המעבר ברצועה (0 למעלה, 1 למטה): מתחלף, כדי שיטיילו גם למעלה ולמטה */
const GAPS = [.6, .28, .74, .36, .7, .3, .56, .76, .32, .64, .26]

/** @param turn מספר האזור: איזה מחסום ראשון */
export function layout(ids: string[], top: number, bottom: number, turn = 0): Field {
  const at = (k: number) => top + (bottom - top) * k
  return {
    top, bottom, length: START + (ids.length - 1) * STEP + END,
    barriers: ids.map((id, i) => ({ id, kind: KINDS[(i + turn) % KINDS.length], x: START + i * STEP, gap: at(GAPS[i % GAPS.length]) })),
    portal: { x: START + (ids.length - 1) * STEP + END - 130, y: at(.5) },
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

/** איפה הדמות עומדת: במעבר, וכשהוא פתוח לידו */
export const guardAt = (f: Field, b: Barrier, open: boolean): P => open ? { x: b.x - 84, y: Math.max(f.top, b.gap - 104) } : { x: b.x - 6, y: b.gap }
/** איפה הילד עומד מולה */
export const meetAt = (f: Field, b: Barrier, open: boolean): P => {
  const g = guardAt(f, b, open)
  return open ? { x: g.x - 82, y: g.y + 6 } : { x: b.x - GUARD - 2, y: b.gap }
}

/** הצד של נקודה ביחס למחסום: 0 = בתוך המעבר */
const side = (b: Barrier, x: number) => (Math.abs(x - b.x) < HALF ? 0 : Math.sign(x - b.x))

/** הדרך אל נקודה, דרך המעברים. blocked = המחסום הסגור שעצר: הדרך נגמרת מול הדמות שלו */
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
      path.push(meetAt(f, b, false))
      return { path, blocked: b }
    }
    if (a) path.push({ x: b.x - dir * OUT, y: b.gap })
    if (z) path.push({ x: b.x + dir * OUT, y: b.gap })
  }
  // צמוד לדמות שבמעבר סגור, מצד אחד שלה לצד השני: מקיפים אותה
  const last = path.at(-1) ?? from, x = (b: Barrier) => b.x - GUARD - 2
  const round = f.barriers.find(b => !open.has(b.id) && Math.max(last.x, to.x) > x(b) && Math.min(last.x, to.x) < b.x && (last.y - b.gap) * (to.y - b.gap) < 0)
  if (round) path.push({ x: x(round), y: last.y }, { x: x(round), y: to.y })
  path.push(to)
  return { path }
}
