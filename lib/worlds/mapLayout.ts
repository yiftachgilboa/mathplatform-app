// מפת העולם: איפה עומד כל אזור, איפה השביל, ומה חייב להישאר פנוי מעצים. הכול מחושב ממספר האזורים ומרוחב החלון.
import type { P } from './field'

/** תחנה במפה: פורטל, מבנה של התחום בצד אחד ושלט בצד השני. y = הרגליים. dir 1 = השלט מימין לפורטל */
export type Stop = { portal: P; house: P; sign: P; dir: 1 | -1 }
export type MapLayout = { cols: number; scale: number; W: number; H: number; stops: Stop[]; road: P[][] }

/** הרוחב של תחנה אחת והמרחק בין שורות, ביחידות של המפה */
const CELL = 336, ROW = 172
export const SIGN_W = 150, PORTAL_W = 66, HOUSE_H = 96, HOUSE_W = 90, KID_H = 62
const TOP = 140, END = 70

export function mapLayout(count: number, width: number): MapLayout {
  const cols = Math.max(1, Math.min(3, Math.floor(width / CELL)))
  const scale = Math.max(.9, Math.min(1.35, width / (cols * CELL))), W = width / scale
  const stops = Array.from({ length: count }, (_, i): Stop => {
    const row = Math.floor(i / cols), k = i % cols, col = row % 2 ? cols - 1 - k : k
    // התחנות מתחלפות בצד ובגובה, כדי שהשביל יתפתל והשורות לא ייראו כמו טבלה
    const dir = (row + col) % 2 ? -1 : 1, x = W / 2 + (col - (cols - 1) / 2) * W / cols, y = TOP + row * ROW + (col % 2 ? 26 : 0)
    return { dir, portal: { x: x - dir * 32, y }, house: { x: x - dir * 114, y: y - 12 }, sign: { x: x + dir * 86, y } }
  })
  const rows = Math.ceil(count / cols)
  /** השביל עובר לפני הפורטל */
  const foot = (s: Stop) => ({ x: s.portal.x, y: s.portal.y + 14 })
  const road = stops.slice(1).map((s, i): P[] => {
    const a = foot(stops[i]), b = foot(s), across = Math.floor(i / cols) === Math.floor((i + 1) / cols)
    if (across) { const m = (b.x - a.x) * .4; return [a, { x: a.x + m, y: a.y + 26 }, { x: b.x - m, y: b.y + 26 }, b] }
    // לשורה הבאה: בטור אחד ישר למטה, ובכמה טורים בקשת מצד חוץ
    if (cols === 1) return [a, { x: a.x, y: a.y + ROW * .45 }, { x: b.x, y: b.y - ROW * .45 }, b]
    const out = Math.max(a.x, b.x) > W / 2 ? 80 : -80
    return [a, { x: a.x + out, y: a.y - 12 }, { x: b.x + out, y: b.y - 34 }, b]
  })
  return { cols, scale, W, H: TOP + (rows - 1) * ROW + (cols > 1 ? 26 : 0) + END, stops, road }
}

/** נקודה על קטע של השביל, t בין 0 ל-1 */
export function roadAt([a, b, c, d]: P[], t: number): P {
  const u = 1 - t, at = (k: 'x' | 'y') => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]
  return { x: at('x'), y: at('y') }
}
