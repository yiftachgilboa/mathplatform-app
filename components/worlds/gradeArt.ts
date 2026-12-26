// הציור של מפת העולם: קרקע שעוברת ממקום למקום, שביל, צמחייה, ציוני דרך, מבני התחום ושערי הפורטלים. אותו מנוע כמו באזור (areaArt.ts).
import { TILT } from '@/components/course/mapBuildings'
import type { Domain } from '@/lib/worlds/content'
import { GATE, HOUSE_H, HOUSE_W, PORTAL_W, SIGN_W, roadAt, type MapLayout } from '@/lib/worlds/mapLayout'
import { widthOf, type Place, type Thing, type Tone } from '@/lib/worlds/places'
import { css, pave, pebble, picture, type Fill, type Pic, type Scenery } from './areaArt'
import { domainArt } from './domainArt'
import { gateArt, placeKit, toneOf, type RGB } from './placeArt'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

type Rect = { x0: number; y0: number; x1: number; y1: number }
type Item = Scenery['flat'][number]
const meet = (a: Rect, b: Rect) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0
const ROAD = 32
/** צד של משבצת צבע בתמונת הקרקע, וכמה רחב המעבר בין מקום למקום */
const CELL = 12, SOFT = 17

export type MapScenery = Scenery & {
  /** הצבעים של כל המפה בתמונה קטנה: הרקע עד שפרוסה מצוירת */
  under: HTMLCanvasElement
  /** הפרוסה מ-y ובגובה h, עם העצמים שלה בלבד */
  slice: (y: number, h: number) => Scenery
  /** משחרר את התמונות של מקומות שרחוקים מ-y0 עד y1 */
  forget: (y0: number, y1: number) => void
}

/** @param k פיקסלים ליחידה. places = המקום של כל אזור */
export function mapScenery(LP: any, m: MapLayout, domains: Domain[], places: Place[], k: number, seed: number): MapScenery {
  const rand = LP.rng(seed * 97 + 5), any = (n: number) => Math.floor(rand() * n)
  const zones = [...new Set(places)].map(place => ({ place, stops: m.stops.filter((_, i) => places[i] === place), kit: placeKit(LP, place, k) }))

  /** כמה כל מקום נוכח בנקודה (הסכום 1): לפי המרחק מהאזורים שלו, עם גבול מתפתל */
  const mixAt = (x: number, y: number): number[] => {
    const wave = m.quiet ? 0 : 15 * Math.sin(x / 58 + y / 300) + 8 * Math.sin(x / 23 + 2)
    const far = zones.map(z => Math.min(...z.stops.map(s => Math.hypot((x - s.mid.x) * .12, y - s.mid.y + wave)))), least = Math.min(...far)
    const all = far.map(d => Math.exp((least - d) / (m.quiet ? SOFT * 2 : SOFT))), sum = all.reduce((a, b) => a + b)
    return all.map(v => v / sum)
  }
  const cw = Math.ceil(m.W / CELL) + 1, ch = Math.ceil(m.H / CELL) + 1
  const mixes = Array.from({ length: cw * ch }, (_, i) => mixAt((i % cw + .5) * CELL, (Math.floor(i / cw) + .5) * CELL))
  /** כמו mixAt, מהרשת שכבר חושבה */
  const near = (x: number, y: number) => mixes[Math.max(0, Math.min(ch - 1, Math.floor(y / CELL))) * cw + Math.max(0, Math.min(cw - 1, Math.floor(x / CELL)))]
  /** תמונה של צבע אחד מכל מקום, מעורבב לפי הנוכחות שלו */
  const blend = (of: (p: Place) => Tone): Fill & object => {
    const tones: RGB[] = zones.map(z => toneOf(LP, z.place, of(z.place))), cv = document.createElement('canvas')
    cv.width = cw; cv.height = ch
    const c = cv.getContext('2d')!, img = c.createImageData(cw, ch)
    mixes.forEach((mix, i) => { for (let n = 0; n < 3; n++) img.data[i * 4 + n] = mix.reduce((sum, w, z) => sum + w * tones[z][n], 0); img.data[i * 4 + 3] = 255 })
    c.putImageData(img, 0, 0)
    return { cv, w: cw * CELL, h: ch * CELL }
  }
  /** איזה מקום גדל כאן. ליד גבול שניהם מתערבבים. pure = עד כמה המקום לבדו */
  const zoneAt = (x: number, y: number) => {
    const mix = mixAt(x, y), pure = Math.max(...mix)
    let r = rand()
    const i = mix.findIndex(w => (r -= w) < 0)
    return { zone: zones[i < 0 ? mix.indexOf(pure) : i], pure }
  }

  const ground = blend(p => p.ground)
  const shadowAt = (y: number) => { const mix = mixAt(m.W / 2, y); return zones[mix.indexOf(Math.max(...mix))].place.shadow }
  const finish = (s: Scenery, flat: (Item & { h: number })[]): MapScenery => ({
    ...s, under: ground.cv,
    slice: (y, h) => ({ ...s, shadow: shadowAt(y + h / 2), flat: flat.filter(t => t.y > y - 60 && t.y - t.h < y + h + 60) }),
    forget: (y0, y1) => { for (const z of zones) if (z.stops.every(q => q.mid.y < y0 - 400 || q.mid.y > y1 + 400)) z.kit.clear() },
  })

  // ---- המפה השקטה: מול כל שלט עצם אחד, ובין הנושאים אבנים קטנות במרחקים שווים ----
  if (m.quiet) {
    const flat = m.stops.map(({ house: { x, y } }, i) => {
      const z = zones.find(q => q.place === places[i])!, t = i % 4 < 2 ? z.place.tall[0] : z.place.bunch[0]
      return { x, y, h: t.h, get pic() { return z.kit.pic(t, 3, t.h) } }
    })
    const stones = m.road.flatMap(r => {
      const pts = Array.from({ length: 61 }, (_, n) => roadAt(r, n / 60)), gone = [0]
      for (let n = 1; n < pts.length; n++) gone.push(gone[n - 1] + Math.hypot(pts[n].x - pts[n - 1].x, pts[n].y - pts[n - 1].y))
      const count = Math.round(gone[60] / 27)
      return Array.from({ length: count }, (_, n) => pebble(pts[gone.findIndex(g => g >= (n + .5) / count * gone[60])], n, 0))
    })
    return finish({ flat, live: [], patches: [], ground, shadow: css([0, 0, 0]), road: { width: ROAD, top: blend(p => p.path.top), edge: blend(p => p.path.edge), bits: [], stones } }, flat)
  }

  // ---- מה פנוי: הפורטלים והמבנים בלי כלום מאחוריהם, השלטים והשביל בלי כלום לפניהם ----
  const flat: (Item & { h: number })[] = [], clear: Rect[] = [], boards: Rect[] = []
  const shared = new Map<string, Pic>()
  const once = (key: string, make: () => any) => { let p = shared.get(key); if (!p) { p = picture(LP, make(), k); shared.set(key, p) } return p }
  const house = (d: Domain) => once('house' + d, () => { const b = LP.bounds(LP.facets(domainArt(LP, d, 100), LP.camera({ a: TILT }))); return domainArt(LP, d, 100 * Math.min(HOUSE_H / b.h, HOUSE_W / b.w)) })
  m.stops.forEach((s, i) => {
    const { box } = house(domains[i]), x = s.house.x - (box.x0 + box.x1) / 2
    flat.push({ pic: house(domains[i]), x, y: s.house.y, h: HOUSE_H }, { pic: once('gate', () => gateArt(LP, GATE.rx, GATE.rz, TILT)), x: s.portal.x, y: s.portal.y - 4, h: 100 })
    clear.push({ x0: x + box.x0 - 4, y0: s.house.y + box.y0 - 4, x1: x + box.x1 + 4, y1: s.house.y + 14 },
      { x0: s.portal.x - PORTAL_W / 2 - 6, y0: s.portal.y - PORTAL_W * 1.6, x1: s.portal.x + PORTAL_W / 2 + 6, y1: s.portal.y + 24 })
    clear.push({ x0: s.sign.x - 24, y0: s.sign.y - 40, x1: s.sign.x + 24, y1: s.sign.y + 26 })   // המוט של השלט
    boards.push({ x0: s.sign.x - SIGN_W / 2, y0: s.sign.y - 108, x1: s.sign.x + SIGN_W / 2, y1: s.sign.y - 26 })
  })
  const road = m.road.flatMap(r => Array.from({ length: 24 }, (_, i) => roadAt(r, i / 24))), last = m.road.at(-1)![3]
  const entry = Array.from({ length: 12 }, (_, i) => ({ x: m.road[0][0].x, y: -40 + i / 12 * (m.road[0][0].y + 40) })), all = [...entry, ...road, last]
  /** עצם שהרגליים שלו ב-(x, y) וגודלו w על h */
  const fits = (x: number, y: number, w: number, h: number) => {
    const b = { x0: x - w / 2, y0: y - h, x1: x + w / 2, y1: y + 6 }
    return !clear.some(r => meet(b, r)) && !boards.some(r => meet({ ...b, y0: y - h * .75 }, r))
      && !all.some(p => b.y0 < p.y + 12 && b.y1 > p.y - 10 && b.x0 < p.x + ROAD / 2 + 5 && b.x1 > p.x - ROAD / 2 - 5)
  }
  /** התמונה נבנית רק כשהפרוסה שלה מצוירת */
  const grow = ({ kit }: typeof zones[number], t: Thing, x: number, y: number, h = t.h) => { const v = any(3) * 7 + 3; flat.push({ x, y, h, get pic() { return kit.pic(t, v, h) } }) }
  const put = (z: typeof zones[number], t: Thing, x: number, y: number, h = t.h) => {
    if (!fits(x, y, widthOf(t) * h / t.h * .9, h * .9)) return false
    grow(z, t, x, y, h)
    return true
  }

  // ---- ציון דרך אחד לכל מקום, שלם בתוך המפה, במקום הפנוי ביותר שלו ----
  for (const z of zones) {
    const t = z.place.landmark, ys = z.stops.map(s => s.mid.y)
    for (const [r, home] of [[1, .6], [.9, .6], [.8, .6], [1, .35], [.8, .35], [.7, .2]]) {
      const h = Math.round(t.h * r), w = widthOf(t) * r, free: { x: number; y: number; at: number }[] = []
      for (let y = Math.max(h + 8, Math.min(...ys) - 90); y < Math.min(m.H - 6, Math.max(...ys) + 150); y += 7) for (let x = w / 2 + 4; x < m.W - w / 2 - 4; x += 12) {
        const zi = zones.indexOf(z), own = Math.min(near(x, y - h * .8)[zi], near(x, y)[zi])
        if (own > home && fits(x, y, w, h)) free.push({ x, y, at: own * 2 - .3 * Math.abs(x - m.W / 2) / m.W + (fits(x, y, w + 20, h + 14) ? .5 : 0) })
      }
      const best = free.sort((a, b) => b.at - a.at)[0]
      if (!best) continue
      flat.push({ x: best.x, y: best.y, h, get pic() { return z.kit.pic(t, 3, h) } })
      clear.push({ x0: best.x - w / 2 - 6, y0: best.y - h - 4, x1: best.x + w / 2 + 6, y1: best.y + 44 })
      break
    }
  }

  // ---- צמחייה: חורשות של מין אחד. דלילה בגבול, ושם שני המקומות מתערבבים ----
  for (let y = -10; y < m.H + 110; y += 24) for (let x = -20 + (y % 48 ? 20 : 0); x < m.W + 40; x += 40) {
    const px = x + (rand() - .5) * 22, py = y + (rand() - .5) * 14, wood = Math.sin(px / 130 + seed) + Math.sin(py / 170 + seed * 2), { zone, pure } = zoneAt(px, py), { tall, bunch, dense } = zone.place
    if (rand() > dense * (pure < .85 ? .55 : 1)) continue
    const t = tall[tall.length > 1 && wood > .3 ? 1 : 0]
    if (put(zone, t, px, py, Math.round(t.h * (.86 + any(3) * .08)))) continue
    // אין מקום לעץ: לפעמים משהו נמוך בשולי החורשה
    if (rand() < .3) put(zone, bunch.at(-1)!, px, py)
  }
  // ---- בשטח הפתוח ליד כל אזור: אשכול, ומדי פעם משהו אחד לבד ----
  m.stops.forEach((s, i) => {
    const y = s.portal.y + 56, x = s.sign.x + (rand() - .5) * 60, { zone } = zoneAt(x, y), { bunch, low } = zone.place
    if (i % 2) { put(zone, low[any(low.length)], x, y); return }
    const t = bunch[0]
    for (let n = 0; n < 4; n++) { const a = rand() * 6.283, d = n ? 10 + rand() * 12 : 0; put(zone, t, x + Math.cos(a) * d, y + Math.sin(a) * d * .5, Math.round(n ? t.h * .7 : t.h)) }
  })
  flat.sort((a, b) => a.y - b.y)

  const path = new Path2D(), [first] = m.road[0]
  path.moveTo(first.x, -40); path.lineTo(first.x, first.y)
  for (const [, b, c, d] of m.road) path.bezierCurveTo(b.x, b.y, c.x, c.y, d.x, d.y)
  // האבנים או הקרשים של כל מקום, לפי המקום שהשביל עובר בו
  const madeAt = (p: { x: number; y: number }) => { const mix = mixAt(p.x, p.y); return zones[mix.indexOf(Math.max(...mix))].place.path.made }
  const bits = (['stones', 'planks'] as const).flatMap(made => pave(all, ROAD, made, rand).filter(b => madeAt(b.pts[0]) === made))
  const patches = Array.from({ length: Math.ceil(m.H / 110) + 2 }, (_, i) => (
    { x: m.W * (.5 + .4 * Math.sin(i * 2.3)), y: i * 110, rx: 170, ry: 46 + 16 * Math.sin(i * 1.7), rot: .06 * Math.sin(i), light: i % 2 !== 0 }))
  return finish({ flat, live: [], patches, ground, shadow: css([0, 0, 0]), road: { path, width: ROAD, top: blend(p => p.path.top), edge: blend(p => p.path.edge), bits } }, flat)
}
