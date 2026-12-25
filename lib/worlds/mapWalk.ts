// ההליכה במפת הנושאים (ה20): איך מגיעים אל שער. חישוב בלבד, והתנועה ב-components/worlds/GradeMap.tsx.
import type { P } from './field'
import { roadAt, type MapLayout } from './mapLayout'

/** השביל כנקודות, מהקצה העליון של המפה. at = הנקודה שלפני כל שער */
export type Trail = { pts: P[]; at: number[] }
const STEP = 24
export function trailOf(m: MapLayout): Trail {
  const first = m.road[0][0], head = [{ x: first.x, y: -40 }, { x: first.x, y: first.y * .4 }]
  return { pts: [...head, ...m.road.flatMap(r => Array.from({ length: STEP }, (_, i) => roadAt(r, i / STEP))), m.road.at(-1)![3]], at: m.stops.map((_, i) => head.length + i * STEP) }
}

const far = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y)
export const lengthOf = (from: P, path: P[]) => path.reduce((sum, p, i) => sum + far(path[i - 1] ?? from, p), 0)
/** דרך ארוכה מזה לאורך השביל מתקצרת לקו ישר, כדי שאף הליכה לא תימשך */
const LONG = 900

/** הדרך אל שער i לאורך השביל. from = null: הילד לא על המסך, ונכנס מהקצה העליון שלו (top), איפה שהשביל חוצה אותו */
export function wayTo({ pts, at }: Trail, from: P | null, i: number, top: number): { start: P; path: P[] } {
  const end = at[i], foot = pts[end]
  let k = end
  if (from) {
    if (far(from, foot) < 140) return { start: from, path: [foot] }
    pts.forEach((p, n) => { if (far(p, from) < far(pts[k], from)) k = n })
  } else while (k > 0 && pts[k].y > top) k--
  const start = from ?? { x: pts[k].x, y: Math.min(top, foot.y) }
  const path = k <= end ? pts.slice(k + (from ? 0 : 1), end + 1) : pts.slice(end, k + 1).reverse()
  return { start, path: path.length && lengthOf(start, path) <= LONG ? path : [foot] }
}
