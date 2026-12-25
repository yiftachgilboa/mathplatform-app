// מה עומד בשטח של אזור: עצים, אשכולות, סלעים וציוני דרך, קטע אחרי קטע. נתונים בלבד, והציור ב-components/worlds/areaArt.ts.
// קטע i = הדרך מהדמות הקודמת עד דמות i. האחרון נגמר בפורטל. כל קטע מחושב לבד, ולכן אפשר לבנות רק את מה שליד הילד.
import { roadOf, type Field, type P } from './field'
import { isFlat, type Place, type Thing } from './places'

/** עצם אחד בקבוצה. dx, dy = ביחס לרגליים של הקבוצה, v = גרסת הציור */
type Part = { t: Thing; h: number; v: number; dx: number; dy: number }
/** קבוצה שעומדת במקום אחד. id = רק למה שהילד יכול למצוא (finds): קבוע לאזור, בכל גודל מסך */
export type Spot = { id?: string; x: number; y: number; parts: Part[] }

export function rng(seed: number) {
  let a = Math.imul(seed | 0, 2654435761) >>> 0 || 1
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261)

/** כמה דברים אפשר למצוא בכל קטע. אותו מספר בטלפון ובמחשב */
export const FINDS = 5
/** המזהה של מציאה n בקטע i. הקטע שאחרי הדמות האחרונה: end */
export const findId = (ids: string[], i: number, n: number) => `${i < ids.length ? ids[i] : ids[i - 1] + ':end'}:${n}`

const one = (t: Thing, r: () => number, h = t.h): Part[] => [{ t, h, v: Math.floor(r() * 3), dx: 0, dy: 0 }]
/** אשכול: אחד גדול, והשאר קטנים סביבו */
const bunch = (t: Thing, r: () => number): Part[] => Array.from({ length: 4 + Math.floor(r() * 3) }, (_, n) => {
  const a = n * 2.4 + r(), d = n ? 13 + r() * 20 : 0
  return { t, h: Math.round(n ? t.h * .7 : t.h), v: n % 3, dx: Math.cos(a) * d, dy: Math.sin(a) * d * .5 }
}).sort((a, b) => a.dy - b.dy)

/** הקטע הפנוי, בלי המחסומים שבקצוות ובלי מה שמטיל צל על נחל */
const span = (f: Field, i: number) => ({ from: i ? f.barriers[i - 1].x + 130 : 60, to: i < f.barriers.length ? f.barriers[i].x - 150 : f.portal.x - 60 })

/** מה שהילד יכול למצוא בקטע: עצם אחד או אשכול, לפעמים ליד השביל ולפעמים בקצה השטח */
export function finds(f: Field, i: number, place: Place): Spot[] {
  const { from, to } = span(f, i), road = roadOf(f, i), kinds = [...place.bunch, ...place.low].filter(t => !isFlat(t)), ids = f.barriers.map(b => b.id)
  return Array.from({ length: FINDS }, (_, n) => {
    const id = findId(ids, i, n), r = rng(hash(id)), x = from + (to - from) * (n + .2 + .6 * r()) / FINDS
    const mid = road.find(p => p.x >= x)!.y, up = mid - 46 - (f.top + 34), down = f.bottom - (mid + 74), above = r() < .5 ? up > 40 : down < 40, far = r(), t = kinds[Math.floor(r() * kinds.length)]
    return { id, x, y: above ? mid - 46 - far * up : mid + 74 + far * down, parts: place.bunch.includes(t) ? bunch(t, r) : one(t, r) }
  })
}

/** השטח הפתוח בקטע: המציאות, ומסביבן חורשות ואשכולות, בלי להסתיר את השביל */
export function openLand(f: Field, i: number, place: Place, seed: number): Spot[] {
  const r = rng(seed * 977 + i * 31 + 7), { from, to } = span(f, i), road = roadOf(f, i), out = finds(f, i, place), singles = [...place.low, ...place.bunch].filter(t => !isFlat(t))
  /** h = הגובה שמעל הרגליים: עץ שעומד מתחת לשביל לא מכסה אותו */
  const fits = (x: number, y: number, room: number, h: number) => x > from && x < to && y > f.top + 24 && y < f.bottom
    && !out.some(s => Math.hypot(s.x - x, (s.y - y) * 1.5) < room) && !road.some(p => Math.abs(p.x - x) < 60 && p.y > y - h - 26 && p.y < y + 44)
  const put = (x: number, y: number, room: number, parts: Part[], h: number) => { if (fits(x, y, room, h)) out.push({ x, y, parts }) }
  for (let cy = f.top + 70; cy < f.bottom; cy += 150) for (let cx = from + 60; cx < to; cx += 200) {
    const x = cx + (r() - .5) * 170, y = cy + (r() - .5) * 120, kind = r(), wood = Math.sin(x / 260 + seed * 1.7) + Math.sin(y / 190 + seed + i * 2)
    // גלים רחבים: חורשה ממין אחד, אחר כך שטח עם אשכולות, וביניהם שטח ריק
    if (wood > .5 && kind < place.dense * 1.7) {
      const t = place.tall[(seed + i) % place.tall.length], n = 2 + Math.floor(r() * 3)
      for (let k = 0; k < n; k++) put(x + (k - (n - 1) / 2) * 54 + (r() - .5) * 20, y + (k % 2 ? 30 : 0) + (r() - .5) * 14, 44, one(t, r, Math.round(t.h * (k ? .84 : 1))), t.h * 1.3)
    } else if (kind < .34) put(x, y, 110, bunch(place.bunch[Math.floor(r() * place.bunch.length)], r), 30)
    else if (kind < .46) put(x, y, 110, one(singles[Math.floor(r() * singles.length)], r), 40)
  }
  return out
}

/** מעל הרצועה שהולכים בה: ציוני דרך בקרחות, וחורשות של מין אחד סביבם. רק נוף */
export function woods(f: Field, i: number, place: Place, seed: number): Spot[] {
  const r = rng(seed * 1009 + i * 53 + 3), { from, to } = span(f, i), edge = f.top - 26
  const x0 = i ? f.barriers[i - 1].x : -40, x1 = i < f.barriers.length ? f.barriers[i].x : f.length + 40
  const river = (n: number) => f.barriers[n] && place.blocks[f.barriers[n].kind].as === 'river'
  const wet = (x: number) => (river(i - 1) && x < x0 + 66) || (river(i) && x > x1 - 118)
  const sights = [place.landmark, ...place.sights], n = Math.max(1, Math.round((to - from) / 1000)), marks: P[] = []
  const out: Spot[] = Array.from({ length: n }, (_, k) => {
    const t = sights[(i * n + k + seed) % sights.length], x = from + (to - from) * (k + .3 + .4 * r()) / n, y = edge - (isFlat(t) ? t.h * .7 : 0)
    marks.push({ x, y })
    return { x, y, parts: [{ t, h: Math.round(t.h * 1.4), v: 0, dx: 0, dy: 0 }] }
  })
  for (let y = -10, odd = false; y < f.top - 24; y += 27, odd = !odd) for (let x = x0 + (odd ? 22 : 0); x < x1; x += 44) {
    const px = x + (r() - .5) * 26, wave = f.top > 300 ? 46 + 46 * Math.sin(px / 260 + seed) : 0, py = Math.min(edge, y + (r() - .5) * 14), near = py > edge - 40 - wave
    if (r() > place.dense * (near ? 1 : 1.6) || (wave && py > edge - wave) || wet(px) || marks.some(m => Math.abs(m.x - px) < 128 && py > m.y - 170)) continue
    const t = place.tall[place.tall.length > 1 && Math.sin(px / 210 + seed) > .25 ? 1 : 0]
    out.push({ x: px, y: py, parts: one(t, r) })
  }
  // בשולי היער: אשכול, או עצם אחד לבד
  for (let x = from + 80; x < to; x += 330) {
    const px = x + r() * 120, t = place.low[Math.floor(r() * place.low.length)]
    if (!marks.some(m => Math.abs(m.x - px) < 150)) out.push({ x: px, y: edge + 8, parts: r() < .4 ? one(t, r) : bunch(place.bunch.at(-1)!, r) })
  }
  return out.sort((a, b) => a.y - b.y)
}
