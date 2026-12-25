// צורת השביל של אזור (ה9): באיזה גובה עומדת כל דמות, ואיך השביל מגיע אליה. נתונים בלבד.
// הצורה נקבעת לפי מספר האזור, קטע אחרי קטע, ולכן אותו אזור נראה תמיד אותו דבר, בכל מסך.
import type { P } from './field'

export function rng(seed: number) {
  let a = Math.imul(seed | 0, 2654435761) >>> 0 || 1
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** פינה של השביל: at = איפה לאורך הקטע (0 עד 1), k = הגובה ברצועה (0 למעלה, 1 למטה) */
type Bend = [at: number, k: number]
/** a, b = הגובה של שתי הדמויות שבקצוות. wide = מתאים רק כשיש ביניהן הפרש גדול */
type Shape = { id: string; wide?: boolean; bends: (a: number, b: number) => Bend[] }
/** הקצה הרחוק יותר משתיהן */
const away = (a: number, b: number) => (a + b > 1 ? -.06 : 1.03)
const SHAPES: Shape[] = [
  { id: 'steps', wide: true, bends: (a, b) => [[.2, a], [.32, (a + b) / 2], [.68, (a + b) / 2], [.8, b]] },              // ישר, ירידה, ישר, ירידה
  { id: 'back', wide: true, bends: (a, b) => [[.62, a], [.71, a + (b - a) * .32], [.29, a + (b - a) * .68], [.38, b]] },       // פונה אחורה וחוזר
  { id: 'late', wide: true, bends: (a, b) => [[.6, a], [.78, b]] },                                                      // ישר ארוך ואז מדרון
  { id: 'over', wide: true, bends: (a, b) => [[.16, a > b ? 1.03 : -.06], [.34, a], [.62, b > a ? 1.03 : -.06], [.86, b]] },
  { id: 'arc', bends: (a, b) => [[.18, away(a, b)], [.82, away(a, b)]] },                                                 // עיקול רחב לקצה השני וחזרה
  { id: 'wave', bends: (a, b) => [[.2, away(a, b)], [.42, away(a, b)], [.62, 1 - away(a, b)], [.84, 1 - away(a, b)]] },  // לקצה אחד, לקצה השני
  { id: 'dip', bends: (a, b) => [[.3, a], [.44, away(a, b)], [.66, away(a, b)], [.8, b]] },                              // ישר, ירידה חדה ועלייה
  { id: 'line', bends: () => [] },                                                                                       // ישר
]

/** הגובה של כל תחנה בדרך, והאחרון הוא הפורטל. גבוה, נמוך ואמצע מתחלפים, ואף פעם לא אותו גובה פעמיים ברצף */
function heights(count: number, r: () => number): number[] {
  const out: number[] = []
  let bag: number[] = [], last = -1
  while (out.length < count) {
    if (!bag.length) { bag = [0, 1, 2].sort(() => r() - .5); if (bag[0] === last) bag.push(bag.shift()!) }
    last = bag.shift()!
    out.push([0, .44, .84][last] + r() * .16)
  }
  return out
}

/** הצורה של אזור שלם: גובה לכל תחנה, ופינות לכל קטע. הקטע הראשון קצר ולכן פשוט */
export function trail(count: number, turn: number): { heights: number[]; bends: Bend[][] } {
  const r = rng(turn * 7919 + 17), hs = heights(count + 1, r), used: string[] = ['line']
  const bends = hs.map((b, i) => {
    if (!i) return []
    const a = hs[i - 1], big = Math.abs(a - b) > .5
    const fit = SHAPES.filter(s => !used.slice(-3).includes(s.id) && (!s.wide || big) && (s.id !== 'line' || i > 2))
    const s = fit[Math.floor(r() * fit.length)]
    used.push(s.id)
    return s.bends(a, b)
  })
  return { heights: hs, bends }
}

const STEP = 12
/** קו דרך הפינות, מעוגל, כנקודות צפופות. cut = כמה מהצלעות נכנס לעיגול של כל פינה */
export function smooth(at: (P & { cut?: number })[]): P[] {
  const out: P[] = [{ x: at[0].x, y: at[0].y }]
  const line = (b: P) => { const a = out.at(-1)!, n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / STEP); for (let j = 1; j <= n; j++) out.push({ x: a.x + (b.x - a.x) * j / n, y: a.y + (b.y - a.y) * j / n }) }
  for (let i = 1; i < at.length - 1; i++) {
    const c = at[i], a = at[i - 1], b = at[i + 1], la = Math.hypot(a.x - c.x, a.y - c.y), lb = Math.hypot(b.x - c.x, b.y - c.y), cut = Math.min(la / 2, lb / 2, c.cut ?? 300)
    if (cut < 1) continue
    const p = { x: c.x + (a.x - c.x) * cut / la, y: c.y + (a.y - c.y) * cut / la }, q = { x: c.x + (b.x - c.x) * cut / lb, y: c.y + (b.y - c.y) * cut / lb }
    line(p)
    const n = Math.max(2, Math.ceil(cut * 2 / STEP))
    for (let j = 1; j <= n; j++) { const t = j / n, u = 1 - t; out.push({ x: u * u * p.x + 2 * u * t * c.x + t * t * q.x, y: u * u * p.y + 2 * u * t * c.y + t * t * q.y }) }
  }
  line(at.at(-1)!)
  return out
}

export const lengthOf = (road: P[]) => road.reduce((s, p, i) => (i ? s + Math.hypot(p.x - road[i - 1].x, p.y - road[i - 1].y) : 0), 0)

/** כמה הדשא ״ארוך״ מהשביל: עד פי כמה כדאי לעקוף בשביל במקום לחתוך ישר */
const GRASS = 2
/** הדרך הטבעית בין שתי נקודות באותו קטע: על השביל כשהוא בכיוון, וישר כשהשביל רחוק או מאריך */
export function along(road: P[], from: P, to: P): P[] {
  const direct = Math.hypot(to.x - from.x, to.y - from.y)
  if (direct < 60) return [to]
  let best = direct * GRASS, pick: [number, number] | null = null
  for (const dir of [1, -1]) {
    // on = הדרך הזולה ביותר לעמוד על הנקודה הזאת של השביל, ואיפה עלו עליו
    let on = Infinity, start = 0
    for (let n = 0, i = dir > 0 ? 0 : road.length - 1; n < road.length; n++, i += dir) {
      const p = road[i]
      if (n) on += Math.hypot(p.x - road[i - dir].x, p.y - road[i - dir].y)
      const join = Math.hypot(p.x - from.x, p.y - from.y) * GRASS
      if (join < on) { on = join; start = i }
      const all = on + Math.hypot(p.x - to.x, p.y - to.y) * GRASS
      if (all < best) { best = all; pick = [start, i] }
    }
  }
  if (!pick) return [to]
  const [a, b] = pick
  return [...(a <= b ? road.slice(a, b + 1) : road.slice(b, a + 1).reverse()), to]
}
