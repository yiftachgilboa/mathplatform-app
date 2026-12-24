// הציור של מפת העולם: קרקע, שביל, יער, מבני התחום ואבני הפורטלים. אותו מנוע כמו באזור (areaArt.ts).
import { TILT } from '@/components/course/mapBuildings'
import type { Domain } from '@/lib/worlds/content'
import { HOUSE_H, HOUSE_W, PORTAL_W, SIGN_W, roadAt, type MapLayout } from '@/lib/worlds/mapLayout'
import { groundColors, picture, sized, type Pic, type Scenery } from './areaArt'
import { domainArt, portalStones } from './domainArt'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

type Rect = { x0: number; y0: number; x1: number; y1: number }
const meet = (a: Rect, b: Rect) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0
const ROAD = 26

/** הגודל שבו המבנה נכנס במקום שלו */
function houseSize(LP: any, domain: Domain) {
  const b = LP.bounds(LP.facets(domainArt(LP, domain, 100), LP.camera({ a: TILT })))
  return 100 * Math.min(HOUSE_H / b.h, HOUSE_W / b.w)
}

/** @param k פיקסלים ליחידה */
export function mapScenery(LP: any, m: MapLayout, domains: Domain[], biomeName: string, k: number, seed: number): Scenery {
  const rand = LP.rng(seed * 97 + 5), biome = LP.biome(biomeName), any = (n: number) => Math.floor(rand() * n)
  const pics = new Map<string, Pic>()
  const pic = (key: string, make: () => any) => {
    let p = pics.get(key)
    if (!p) { p = picture(LP, make(), k); pics.set(key, p) }
    return p
  }
  const tall = biome.decor.filter((d: any) => d.tall), low = biome.decor.filter((d: any) => d.mk === 'stump' || d.mk === 'log')
  const flat: Scenery['flat'] = []

  // ---- מה פנוי: הפורטלים והמבנים בלי כלום מאחוריהם, השלטים והשביל בלי כלום לפניהם ----
  const clear: Rect[] = [], boards: Rect[] = []
  m.stops.forEach((s, i) => {
    const house = pic('house' + domains[i], () => domainArt(LP, domains[i], houseSize(LP, domains[i]))), { box } = house, x = s.house.x - (box.x0 + box.x1) / 2
    flat.push({ pic: house, x, y: s.house.y }, { pic: pic('stones', () => portalStones(LP, PORTAL_W * 1.15)), x: s.portal.x, y: s.portal.y - 4 })
    clear.push({ x0: x + box.x0 - 4, y0: s.house.y + box.y0 - 4, x1: x + box.x1 + 4, y1: s.house.y + 14 },
      { x0: s.portal.x - PORTAL_W / 2 - 6, y0: s.portal.y - PORTAL_W * 1.6, x1: s.portal.x + PORTAL_W / 2 + 6, y1: s.portal.y + 24 })
    clear.push({ x0: s.sign.x - 12, y0: s.sign.y - 40, x1: s.sign.x + 12, y1: s.sign.y + 8 })   // המוט של השלט
    boards.push({ x0: s.sign.x - SIGN_W / 2, y0: s.sign.y - 90, x1: s.sign.x + SIGN_W / 2, y1: s.sign.y - 26 })
  })
  const road = m.road.flatMap(r => Array.from({ length: 16 }, (_, i) => roadAt(r, i / 15)))
  /** עצם שהרגליים שלו ב-(x, y) וגודלו w על h */
  const fits = (x: number, y: number, w: number, h: number) => {
    const b = { x0: x - w / 2, y0: y - h, x1: x + w / 2, y1: y + 6 }
    return !clear.some(r => meet(b, r)) && !boards.some(r => meet({ ...b, y0: y - h * .75 }, r))
      && !road.some(p => meet(b, { x0: p.x - ROAD / 2 - 3, y0: p.y - 8, x1: p.x + ROAD / 2 + 3, y1: p.y + 8 }))
  }
  const put = (p: Pic, x: number, y: number, r = 1) => {
    const w = p.box.x1 - p.box.x0
    if (fits(x, y, w * r, -p.box.y0 * r)) { flat.push({ pic: p, x, y }); return true }
    return false
  }

  // ---- היער: חורשות של מין אחד, צפופות היכן שיש מקום ----
  for (let y = -10; y < m.H + 110; y += 24) for (let x = -20 + (y % 48 ? 20 : 0); x < m.W + 40; x += 40) {
    const px = x + (rand() - .5) * 22, py = y + (rand() - .5) * 14, v = any(4), wood = Math.sin(px / 130 + seed) + Math.sin(py / 170 + seed * 2)
    if (rand() < .3) continue
    const kind = tall.length > 1 && wood > .3 ? 1 : 0, h = 74 + any(3) * 9
    const tree = pic(`tree${kind}|${v}|${h}`, () => sized(LP, size => tall[kind].make({ size, seed: v * 7 + 3 }), h))
    if (put(tree, px, py, .9)) continue
    // אין מקום לעץ: לפעמים שיח בשולי החורשה
    if (rand() < .3) put(pic(`bush${v}`, () => sized(LP, size => LP.make.bush({ size, seed: v + 2, mat: biome.top }), 24)), px, py)
  }
  // ---- בשטח הפתוח: אשכולות פרחים, ומדי פעם גדם או בול עץ ----
  m.stops.forEach((s, i) => {
    const y = s.portal.y + 52, x = s.sign.x + (rand() - .5) * 60
    if (i % 3 === 1 && low.length) { const d = low[any(low.length)]; put(pic(d.id, () => d.make({ size: d.size * 78, seed: 4 })), x, y); return }
    const kind = any(3)
    for (let n = 0; n < 5; n++) { const a = rand() * 6.283, d = n ? 8 + rand() * 13 : 0, h = n ? 14 : 22; put(pic(`flower${kind}|${h}`, () => sized(LP, size => LP.make.flower({ size, seed: kind + 1 }), h)), x + Math.cos(a) * d, y + Math.sin(a) * d * .5) }
  })
  flat.sort((a, b) => a.y - b.y)

  const path = new Path2D(), [first] = m.road[0], last = m.road.at(-1)![3]
  path.moveTo(first.x, -40); path.lineTo(first.x, first.y)
  for (const [, b, c, d] of m.road) path.bezierCurveTo(b.x, b.y, c.x, c.y, d.x, d.y)
  path.lineTo(last.x, last.y)
  const patches = Array.from({ length: Math.ceil(m.H / 110) + 2 }, (_, i) => (
    { x: m.W * (.5 + .4 * Math.sin(i * 2.3)), y: i * 110, rx: 170, ry: 46 + 16 * Math.sin(i * 1.7), rot: .06 * Math.sin(i), light: i % 2 !== 0 }))
  return { flat, live: [], path, road: ROAD, patches, colors: groundColors(LP, biomeName) }
}
