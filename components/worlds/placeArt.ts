// העצמים של המקומות (lib/worlds/places.ts): מהספרייה, ומה שחסר בה בנוי כאן מהגופים שלה. לצפייה: /worlds-test/art.
import type { Mat, Place, Thing, Tone } from '@/lib/worlds/places'
import { picture, sized, type Pic } from './areaArt'
import { box } from './domainArt'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

const matOf = (LP: any, m: Mat) => (Array.isArray(m) ? LP.themes[m[0]].mat[m[1]] : LP.mat[m])
/** עצמים נבנים בערכת הצבע של המקום, והספרייה חוזרת ליום */
function inTheme<T>(LP: any, theme: string, make: () => T): T {
  LP['useTheme'](theme)
  try { return make() } finally { LP['useTheme']('day') }
}

/** חומר בערכת הצבע של המקום */
export const matIn = (LP: any, place: Place, m: Mat) => inTheme(LP, place.theme, () => matOf(LP, m))

export type RGB = [number, number, number]
export function toneOf(LP: any, place: Place, [mat, at]: Tone): RGB {
  const stops: RGB[] = matIn(LP, place, mat).stops, i = Math.min(stops.length - 2, Math.floor(at))
  return stops[i].map((v, n) => v + (stops[i + 1][n] - v) * (at - i)) as RGB
}

const thing = (...meshes: any[]) => ({ meshes: meshes.flat(), ordered: true, x: 0, y: 0, z: 0 })
/** שטח שטוח על הקרקע, עם פאות */
const pool = (LP: any, S: number, mat: any, seed: number, x = 0, y = 0) => { const o = LP.make.water({ rx: S * .5, ry: S * .5, seed, x, y }); o.meshes[0].mat = mat ?? LP.mat.water; return o.meshes }
const lily = (LP: any, S: number, x: number, y: number, seed: number) => LP.make.lily({ size: S * .2, x, y, z: S * .01, seed }).meshes
/** חבית של טבעות: רדיוס וגובה לכל טבעת */
function rings(LP: any, n: number, rs: [number, number][], mat: any, seed: number) {
  const m = new LP.Mesh(mat, seed), rand = LP.rng(seed), all = rs.map(([r, z], i) => LP.ring(m, n, { r, z, off: i % 2 ? .5 : 0, jr: .07, ja: .25 }, rand))
  all.slice(1).forEach((b, i) => LP.stitch(m, all[i], b))
  return m
}

/** מה שאין ב-LP.make. גודל 100 = הרוחב בערך */
const OWN: Record<string, (LP: any, S: number, seed: number, mat: any) => any> = {
  // אשכול גבישים: אחד גבוה ושניים לידו
  shard: (LP, S, seed, mat) => thing(...[[.06, .1, .5, 1.9, 1], [-.26, 0, .34, 1.5, 2], [.3, -.1, .28, 1.2, 3]].map(([x, y, k, h, n]) => LP.make.rock({ size: S * k, h, x: S * x, y: S * y, seed: seed * 7 + n, mat }).meshes)),
  iceBlock: (LP, S, seed) => thing(box(LP, S, S * .8, S * .62, LP.mat.ice, seed).rotZ((seed % 5 - 2) * .1)),
  brickBlock: (LP, S, seed) => thing(box(LP, S, S * .6, S * .62, LP.mat.brick, seed), box(LP, S * 1.08, S * .68, S * .1, LP.mat.plaster, seed + 1).move(0, 0, S * .62)),
  crate: (LP, S, seed) => thing(box(LP, S * .9, S * .8, S * .7, LP.mat.wood, seed), ...[-.36, .36].map((x, i) => box(LP, S * .1, S * .84, S * .73, LP.mat.woodEnd, seed + 2 + i).move(S * x, 0, 0))),
  // פנס רחוב
  lamp: (LP, S, seed) => thing(
    LP.cylinder(6, .8, LP.mat.iron, seed).scale(S * .1, S * .1, S * .08), LP.limb([0, 0, 0], [0, 0, S * .8], S * .035, S * .028, LP.mat.iron, seed + 1, 6),
    LP.icosphere(0, LP.mat.lampLight, seed + 2).scale(S * .12, S * .12, S * .13).move(0, 0, S * .88), LP.cylinder(6, .3, LP.mat.iron, seed + 3).scale(S * .13, S * .13, S * .08).move(0, 0, S * .98)),
  pond: (LP, S, seed) => thing(pool(LP, S, null, seed)),
  lilyPond: (LP, S, seed) => thing(pool(LP, S, null, seed), lily(LP, S, -S * .16, S * .1, 3), lily(LP, S, S * .14, -S * .12, 5), lily(LP, S, S * .2, S * .2, 8)),
  crater: (LP, S, seed) => thing(pool(LP, S, LP.mat.stone, seed), pool(LP, S * .7, LP.mat.earth, seed + 1, S * .02, -S * .03)),
  // מפרץ קטן עם ספינה
  bay: (LP, S, seed) => thing(pool(LP, S * 1.25, null, seed), LP.make.ship({ size: S * .62, rot: 1.1, seed: 2, z: -S * .02 }).meshes),
  mooring: (LP, S, seed) => thing(pool(LP, S * 1.2, null, seed), lily(LP, S, -S * .4, -S * .18, 3), lily(LP, S, S * .4, S * .1, 5), LP.make.rowboat({ size: S * .6, rot: 1.05, seed: 2 }).meshes),
  // הר געש קטן, בגובה של מבנה
  vent: (LP, S, seed) => thing(
    rings(LP, 9, [[S * .5, 0], [S * .34, S * .26], [S * .2, S * .52], [S * .15, S * .6]], LP.mat.stoneDark, seed),
    LP.icosphere(0, LP.mat.fire, seed + 1).scale(S * .16, S * .16, S * .07).move(0, 0, S * .59),
    ...[[-.05, -.2, .5], [.11, -.24, .4]].map(([x, y, z], i) => LP.limb([S * x, S * y * .9, S * (z + .08)], [S * x * 2, S * y * 1.9, S * (z - .32)], S * .045, S * .02, LP.mat.fire, seed + 3 + i, 4))),
}

/** עצם של מקום בגובה h (ברירת מחדל: הגובה שלו במפה) */
export function thingArt(LP: any, place: Place, t: Thing, h = t.h, seed = 1) {
  return inTheme(LP, place.theme, () => {
    const mat = t.mat && matOf(LP, t.mat), own = OWN[t.mk]
    return sized(LP, size => (own ? own(LP, size, seed, mat) : LP.make[t.mk]({ ...t.o, ...(mat && { mat }), size, seed })), h)
  })
}
const FLAT = new Set(['pond', 'lilyPond', 'crater'])
export const isFlat = (t: Thing) => FLAT.has(t.mk)
/** הרוחב ביחס לגובה, בערך: מה שצריך כדי לבחור מקום בלי לצייר קודם */
const WIDE: Record<string, number> = {
  tree: .85, pine: .5, cactus: .6, palm: .95, shard: .8, lamp: .35, rock: 1.5, bush: 1.5, flower: 1, toadstool: 1.1, stump: 1.3, log: 3, pond: 3.4, lilyPond: 3.4, crater: 3.4,
  house: 1.5, stepTemple: 1.5, igloo: 1.8, officeTower: .6, bay: 1.7, stumpHouse: 1.1, mushroomHouse: 1.1, skyscraper: .6, ruin: 1.7, tallTower: .4, vent: 1.4, mooring: 1.7, tower: .5, ufo: 1.2,
}
export const widthOf = (t: Thing) => t.h * WIDE[t.mk]

/** התמונות של מקום אחד: כל עצם מצויר פעם אחת, כשצריך אותו */
export function placeKit(LP: any, place: Place, k: number) {
  const pics = new Map<string, Pic>()
  return {
    pic(t: Thing, seed: number, h = t.h): Pic {
      const key = `${t.mk}|${t.mat}|${JSON.stringify(t.o)}|${h}|${seed}`
      let p = pics.get(key)
      if (!p) { p = picture(LP, thingArt(LP, place, t, h, seed), k, !isFlat(t)); pics.set(key, p) }
      return p
    },
    clear() { for (const p of pics.values()) p.cv.width = p.cv.height = 0; pics.clear() },
  }
}

/** השער של הפורטל: טבעת אבנים שעומדת על הקרקע. rx, rz = חצי הרוחב וחצי הגובה של הפתח */
export function gateArt(LP: any, rx: number, rz: number, tilt: number) {
  const n = 13, z0 = rz / Math.cos(tilt) + 3
  const stones = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (i + .5) / n * Math.PI * 2, w = 2 * Math.PI * (rx + rz) / 2 / n
    return box(LP, w * 1.12, rx * .6, rx * .5, i % 3 === 1 ? LP.mat.plaster : LP.mat.masonry, 30 + i).move(0, 0, -rx * .25).rotY(a + Math.PI / 2).move(Math.cos(a) * (rx + 5), 0, z0 + Math.sin(a) * (rz + 5))
  })
  const base = [[-1.15, 0, .85, 3], [1.2, -.1, .95, 8], [.45, -.5, .5, 5]].flatMap(([x, y, k, seed]) => LP.make.rock({ size: rx * k, h: .7, seed, x: rx * x, y: rx * y, mat: LP.mat.masonry }).meshes)
  return thing(...stones, ...base)
}

/** המוט של השלט: עמוד עץ בפאות, כתף מתחת ללוח ואבנים בבסיס */
export function postArt(LP: any, S: number) {
  const { wood, woodEnd, masonry } = LP.mat
  return thing(
    LP.make.rock({ size: S * .2, h: .7, seed: 4, x: -S * .12, y: S * .03, mat: masonry }).meshes,
    LP.limb([0, 0, 0], [0, 0, S], S * .085, S * .07, wood, 12, 6),
    LP.limb([0, -S * .04, S * .66], [-S * .24, -S * .04, S * .97], S * .04, S * .035, wood, 14, 5), LP.limb([0, -S * .04, S * .66], [S * .24, -S * .04, S * .97], S * .04, S * .035, wood, 15, 5),
    LP.cylinder(6, 1, woodEnd, 16).scale(S * .1, S * .1, S * .09).move(0, 0, S * .58),
    LP.make.rock({ size: S * .24, h: .75, seed: 3, x: S * .12, y: -S * .05, mat: masonry }).meshes, LP.make.rock({ size: S * .16, h: .7, seed: 9, x: -S * .05, y: -S * .1, mat: masonry }).meshes)
}
let post: React.CSSProperties | undefined
/** התמונה של המוט לכל השלטים (‎.w-board), מצוירת פעם אחת */
export function postVars(LP: any): React.CSSProperties | undefined {
  if (!LP) return undefined
  return post ??= { '--post': `url(${picture(LP, sized(LP, size => postArt(LP, size), 60), 3).cv.toDataURL()})` } as React.CSSProperties
}
