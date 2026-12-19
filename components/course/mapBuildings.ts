/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */
// המבנים של המפה (יפתח, 19.12.2026): מבנה לכל סוג פעילות, מצויר פעם אחת לכל סוג (תמונה) ונשמר.
// קולנוע לסרטון, תחנת משטרה להתנסות, מקדש לחזרה, בית עם כדורגל למבחן,
// אגם עם ספינה לפיראטים, מגדל לטיפוס, איים מרחפים עם פורטל לשאר המשחקים.
import type { Building } from '@/lib/course/buildings'

export const TILT = .3
export type Box = { x0: number; y0: number; x1: number; y1: number }
export type Facet = { pts: number[][]; fill: string; over?: boolean }

/** חלק שזז: ספינה שמפליגה בין הגדות, או אי שמרחף למעלה ולמטה */
export type Mover = { type: 'ship' | 'bob'; svg: string; box: Box; phase: number; amp: number }
export type BSpec = {
  kind: Building
  /** כל המבנה (כולל צל), ביחס לנקודה שבה הוא עומד על הקרקע (0,0) */
  box: Box
  still: { svg: string; box: Box }
  /** הצל על הקרקע (נצבע בשקיפות על ידי הדף) */
  shadow: string
  movers: Mover[]
  /** כל הפאות במצבן ההתחלתי — לפיצוץ */
  facets: Facet[]
  /** איפה נכנסים, ואם יש דלת שנפתחת */
  door: [number, number]
  doorway: boolean
  doorW: number
  /** הכניסה בצד (המקדש) */
  sideDoor?: boolean
}

type Part = { obj: any; dx?: number; dy?: number; mover?: 'ship' | 'bob'; phase?: number; face?: boolean; door?: boolean }

/** אור גבוה לצל בלבד: צל קצר שנופל קצת הצידה ואחורה */
function shadowCam(cam: any) {
  const [a, b, c] = cam.L, k = .45, n = Math.hypot(a * k, b * k, c)
  return { ...cam, L: [a * k / n, b * k / n, c / n] }
}
const merge = (a: Box, b: Box): Box => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) })
const camOf = (LP: any, p: Part) => LP.camera({ a: TILT, ox: p.dx ?? 0, oy: p.dy ?? 0 })

/** הגודל (k) שבו המבנה נכנס בגובה וברוחב היעד */
function fit(LP: any, build: (k: number) => Part[], h: number, w: number): number {
  let bx: Box | null = null
  for (const p of build(1)) {
    const b = LP.bounds(LP.facets(p.obj, camOf(LP, p)))
    const q = { x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h }
    bx = bx ? merge(bx, q) : q
  }
  return bx ? Math.min(h / (bx.y1 - bx.y0), w / (bx.x1 - bx.x0)) : 1
}

/** גודל יעד לכל מבנה (גובה, רוחב מרבי) ביחידות המפה: הדמות ≈ 46 */
const TARGET: Record<Building, [number, number]> = {
  cinema: [112, 128], police: [108, 120], temple: [236, 300], soccer: [128, 118], lake: [96, 170], tower: [176, 112], islands: [150, 170], shop: [128, 150],
}

function parts(LP: any, kind: Building, k: number): Part[] {
  const S = (n: number) => n * k
  switch (kind) {
    case 'cinema': return [{ obj: LP.make.cinema({ size: S(100), seed: 3 }), door: true }]
    case 'police': return [
      { obj: LP.make.policeStation({ size: S(100), seed: 3 }), door: true },
      // הבלש עומד בחוץ, ליד הדלת
      { obj: LP.make.buddy({ outfit: 'detective', size: S(38), pose: 'stand', seed: 2 }), dx: S(46), dy: S(15), face: true },
    ]
    case 'temple': return [{ obj: LP.make.stepTemple({ size: S(100), seed: 3, plinth: false, palms: .5 }), door: true }]
    case 'soccer': return [{ obj: LP.make.dome({ size: S(100), seed: 3, ball: 'soccer' }), door: true }]
    case 'shop': return [{ obj: LP.make.supermarket({ size: S(100), seed: 3 }), door: true }]
    case 'tower': return [{ obj: LP.make.officeTower({ size: S(100), seed: 4, mat: 'towerBlue', windows: 'windowLight', top: 'antenna' }), door: true }]
    case 'lake': {
      const rx = S(60), ry = rx * .92, out: Part[] = [{ obj: LP.make.water({ rx, ry, seed: 5 }), door: true }]
      // סלעים ודקלים על החוף; הספינה מפליגה באמצע
      const spots: [number, number, number][] = [[-1.05, -.2, 11], [-.9, .45, 9], [1.05, .1, 12], [.85, -.55, 8], [-.45, -.95, 10], [.35, -1, 9], [1.0, .6, 7]]
      spots.forEach(([a, b, r], i) => out.push({ obj: LP.make.rock({ size: S(r), h: .8, seed: 20 + i, x: a * rx, y: b * ry }) }))
      out.push({ obj: LP.make.palm({ size: S(30), seed: 7, x: -rx * 1.1, y: -ry * .3 }) }, { obj: LP.make.palm({ size: S(25), seed: 8, x: rx * 1.1, y: ry * .1 }) })
      out.push({ obj: LP.make.ship({ size: S(54), seed: 2, rot: -Math.PI / 2, x: 0, y: 0, z: 2 }), dy: S(9), mover: 'ship', phase: 0 })
      return out
    }
    case 'islands': {
      const isl = (rx: number, ry: number, d: number, x: number, y: number, z: number, seed: number) =>
        LP.make.island({ rx: S(rx), ry: S(ry), depth: S(d), seed, x: S(x), y: S(y), z: S(z) })
      return [
        { obj: isl(60, 50, 44, 0, 0, 18, 1), mover: 'bob', phase: 0 },
        { obj: LP.make.portal({ size: S(58), seed: 2, x: S(2), y: S(-4), z: S(18) }), mover: 'bob', phase: 0, door: true },
        { obj: isl(30, 24, 26, -88, -22, 52, 3), mover: 'bob', phase: 2.1 },
        { obj: LP.make.tree({ size: S(34), seed: 4, kind: 'round', x: S(-88), y: S(-24), z: S(52) }), mover: 'bob', phase: 2.1 },
        { obj: isl(26, 22, 22, 84, 8, 34, 5), mover: 'bob', phase: 4.2 },
        { obj: LP.make.rock({ size: S(14), seed: 6, x: S(86), y: S(8), z: S(34) }), mover: 'bob', phase: 4.2 },
      ]
    }
  }
}

const CACHE = new Map<string, BSpec & { LP: any }>()

/** המבנה: תמונה אחת לחלק הקבוע ותמונה לכל חלק שזז. מצויר פעם אחת לכל סוג */
export function buildingSpec(LP: any, kind: Building): BSpec {
  const hit = CACHE.get(kind)
  if (hit && hit.LP === LP) return hit
  LP['useTheme']('day')
  const [th, tw] = TARGET[kind]
  const k = fit(LP, kk => parts(LP, kind, kk), th, tw)
  const list = parts(LP, kind, k)
  // סדר הציור הוא סדר הרשימה (מה שעומד על משהו בא אחריו)
  const withY = list.map(p => ({ p }))
  let stillSvg = '', shadows = '', stillBox: Box | null = null, all: Box | null = null, doorBox: Box | null = null
  const facets: Facet[] = []
  const groups = new Map<string, { svg: string; box: Box | null; type: 'ship' | 'bob'; phase: number }>()
  for (const { p } of withY) {
    const cam = camOf(LP, p), fl: Facet[] = LP.facets(p.obj, cam), b = LP.bounds(fl)
    const box: Box = { x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h }
    facets.push(...fl)
    all = all ? merge(all, box) : box
    shadows += LP.castShadow(p.mover === 'bob' ? { ...p.obj, z: 0 } : p.obj, shadowCam(cam))   // צל מוטל לכיוון האור בכל המבנים; איים מרחפים — הצל על הקרקע מתחתם   // הצל על הקרקע תמיד בחלק הקבוע: האי מרחף, והצל נשאר
    const svg = LP.polys(fl) + (p.face && p.obj.face ? LP.face(p.obj, cam) : '')
    if (p.door && !doorBox) doorBox = box
    if (p.mover) {
      const gk = p.mover + ':' + (p.phase ?? 0), g = groups.get(gk) ?? { svg: '', box: null, type: p.mover, phase: p.phase ?? 0 }
      g.svg += svg; g.box = g.box ? merge(g.box, box) : box
      groups.set(gk, g)
    } else {
      stillSvg += svg
      stillBox = stillBox ? merge(stillBox, box) : box
    }
  }
  const pad = 16
  const whole: Box = { x0: all!.x0 - pad, y0: all!.y0 - pad, x1: all!.x1 + pad, y1: all!.y1 + pad }
  const movers: Mover[] = [...groups.values()].map(g => ({
    type: g.type, svg: g.svg, box: g.box!, phase: g.phase,
    amp: g.type === 'ship' ? (whole.x1 - whole.x0) * .2 : 2.6,
  }))
  const db = doorBox ?? all!
  // הכניסה (לפני המבנה, שהדמות תעבור לפניו): בבית — מרכז החזית; בפורטל — מתחת לאי; באגם — החוף הקרוב
  const door: [number, number] = [kind === 'islands' ? (db.x0 + db.x1) / 2 : 0, kind === 'lake' ? all!.y1 - 8 : kind === 'islands' ? db.y1 + 34 : db.y1 - 5]
  const spec = {
    kind, box: whole, still: { svg: stillSvg, box: stillBox ? merge(whole, stillBox) : whole }, shadow: shadows, movers, facets, door,
    doorway: kind !== 'lake' && kind !== 'islands',
    sideDoor: kind === 'temple',
    doorW: Math.max(11, Math.min(20, (db.x1 - db.x0) * .11)),
    LP,
  }
  CACHE.set(kind, spec)
  return spec
}

/** איפה המבנה של תחנה עומד: מצד התחנה שיש בו יותר מקום, צמוד לאריח (ביחידות המפה) */
export function placeBuilding(spec: BSpec, stationX: number, stationY: number, mapW: number): { x: number; y: number; side: number } {
  const side = stationX < mapW / 2 ? 1 : -1, near = 40
  let x = side > 0 ? stationX + near - spec.box.x0 : stationX - near - spec.box.x1
  x = Math.max(6 - spec.box.x0, Math.min(mapW - 6 - spec.box.x1, x))
  return { x, y: stationY + 2, side }
}

/** נקודת הכניסה של מבנה שעומד בצד side של התחנה: במקדש — בקצה הקרוב לתחנה (כניסה מהצד) */
export function doorOf(spec: BSpec, side: number): [number, number] {
  if (spec.sideDoor) return [side > 0 ? spec.box.x0 + 30 : spec.box.x1 - 30, spec.box.y1 - 24]
  return spec.door
}
