// הבית שהוא חנות (ה12): קיר בהיר, גגון פסים, גג סגול כמו כפתור החנות, וזרוע מימין שעליה תלוי השלט.
// הצבעים שלו זהים בכל העולמות, כדי שילד ילמד לזהות אותו. עוד לא אושר. לצפייה: /worlds-test/art.
import { HOUSE } from '@/lib/worlds/land'
import { TILT } from '@/components/course/mapBuildings'
import { picture } from './areaArt'
import { box } from './domainArt'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

const W = HOUSE.w, D = W * .58, UP = W * .06, H = W * .6, DOOR = { w: W * .28, h: W * .47 }
const thing = (meshes: any[]) => ({ meshes, ordered: true, x: 0, y: 0, z: 0 })
/** משטח של ארבע נקודות (נגד כיוון השעון, מבחוץ) עם מרכז שבולט מעט: ארבע פאות */
function face(LP: any, q: number[][], mat: any, seed: number, puff: number[] = [0, 0, 0]) {
  const m = new LP.Mesh(mat, seed), v = q.map(p => m.add(p)), c = q.reduce((a, p) => a.map((n, i) => n + p[i] / 4), [0, 0, 0]).map((n, i) => n + puff[i]), mid = m.add(c)
  v.forEach((a, i) => m.tri(mid, a, v[(i + 1) % 4]))
  m.center = [c[0] - puff[0], c[1] + W, c[2] - W]
  return m
}

/** הראשית = אמצע הקיר הקדמי, על הקרקע */
export function houseArt(LP: any) {
  const { mat } = LP, top = UP + H, a = W * .57, b = D * .12, back = D * 1.1, ridge = W * .24, rz = top + W * .3, ry = D * .5, n = 7, aw = W * .98 / n, x = HOUSE.door, win = W * .22
  const flat = (w: number, h: number, cx: number, z: number, y: number, m: any, seed: number) => box(LP, w, 2, h, m, seed).move(cx, y, z)
  const body = [
    box(LP, W * 1.08, D * 1.06, UP, mat.masonry, 201).move(0, D * .47, 0),
    box(LP, W, D, H, mat.plaster, 202).move(0, D / 2, UP),
    // הגג: מדרון קדמי ושני צדדים
    face(LP, [[-a, -b, top - 2], [-a, back, top - 2], [-ridge, ry, rz], [-ridge, ry, rz]], mat.violet, 203),
    face(LP, [[a, back, top - 2], [a, -b, top - 2], [ridge, ry, rz], [ridge, ry, rz]], mat.violet, 204),
    face(LP, [[-a, -b, top - 2], [a, -b, top - 2], [ridge, ry, rz], [-ridge, ry, rz]], mat.violet, 205, [0, -3, 2]),
    // הפתח, מואר מבפנים, והחלון
    flat(DOOR.w + W * .06, DOOR.h + W * .035, x, UP * .5, -1, mat.wood, 210), flat(DOOR.w, DOOR.h, x, UP * .5, -3, mat.windowLight, 211),
    flat(W * .32, W * .27, win, UP + W * .16, -1, mat.wood, 212), flat(W * .26, W * .21, win, UP + W * .19, -3, mat.windowLight, 213),
    box(LP, W * .36, W * .06, W * .035, mat.woodEnd, 214).move(win, -W * .03, UP + W * .13),
    // הגגון
    ...Array.from({ length: n }, (_, i) => {
      const l = -W * .49 + aw * i, r = l + aw, z = UP + H * .98, y = -W * .15, lip = z - W * .13, m = i % 2 ? mat.white : mat.violet
      return [face(LP, [[l, y, lip], [r, y, lip], [r, -1, z], [l, -1, z]], m, 220 + i), face(LP, [[l + 1, y, lip - W * .055], [r - 1, y, lip - W * .055], [r, y, lip], [l, y, lip]], m, 230 + i, [0, -2, -1])]
    }).flat(),
  ]
  // הזרוע של השלט, בלי צל: היא דקה, והצל שלה נראה כמו קו על הדשא
  const arm = [
    LP.limb([W * .5, 2, UP + H * .62], [W * .74, 2, UP + H * .93], 3, 3, mat.wood, 240, 5),
    LP.limb([W * .46, 0, UP + H * .95], [W * .5 + HOUSE.sign, 0, UP + H * .95], 4.4, 4, mat.wood, 241, 6),
  ]
  return { ...thing([...body, ...arm]), casts: body }
}
/** הדלת, באותה ראשית: נפתחת בדפדפן כשהילד נכנס */
export function doorArt(LP: any) {
  const { mat } = LP, x = HOUSE.door, w = DOOR.w, h = DOOR.h
  return thing([
    box(LP, w, 3, h, mat.woodEnd, 251).move(x, -5, UP * .5),
    ...[.12, .56].map((z, i) => box(LP, w * .7, 2, h * .32, mat.wood, 252 + i).move(x, -8, UP * .5 + h * z)),
    LP.icosphere(0, mat.gold, 255).scale(4).move(x + w * .38, -10, UP * .5 + h * .48),
  ])
}
/** איפה השלט נתלה: ביחידות העולם, ביחס לראשית */
export const HANG = { x: W * .5 + HOUSE.sign * .56, y: -(UP + H * .95) * Math.cos(TILT) }

let door: { url: string; box: { x0: number; y0: number; x1: number; y1: number } } | undefined
/** הדלת של כל הבתים היא אותה תמונה, מצוירת פעם אחת. sc = פיקסלים ליחידה */
export function doorEl(LP: any, el: HTMLElement, sc: number) {
  if (!door) { const pic = picture(LP, doorArt(LP), 3, false); door = { url: `url(${pic.cv.toDataURL()})`, box: pic.box } }
  const { x0, y0, x1, y1 } = door.box
  el.style.cssText = `left:${x0 * sc}px;top:${y0 * sc}px;width:${(x1 - x0) * sc}px;height:${(y1 - y0) * sc}px;background-image:${door.url}`
}
