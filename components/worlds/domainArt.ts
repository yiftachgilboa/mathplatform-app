// הארט החדש של מפת העולם (מ3): מבנה לכל תחום ודגל. מורכב מהגופים ומהחומרים של הספרייה (art/lowpoly.js),
// מחוץ לספרייה עד שיפתח מאשר. לצפייה: /worlds-test/art.
import type { Domain } from '@/lib/worlds/content'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

/** קופסת ״כרית״ כמו בספרייה: מרכז כל צד בולט מעט, ולכן ארבע פאות רכות */
function box(LP: any, w: number, d: number, h: number, mat: any, seed: number) {
  const m = new LP.Mesh(mat, seed), b = .06 * Math.min(w, d, h), x = w / 2, y = d / 2
  const v = [[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0], [-x, -y, h], [x, -y, h], [x, y, h], [-x, y, h]].map(p => m.add(p))
  const sides: [number[], number[]][] = [[[0, 1, 5, 4], [0, -y - b, h / 2]], [[1, 2, 6, 5], [x + b, 0, h / 2]], [[2, 3, 7, 6], [0, y + b, h / 2]], [[3, 0, 4, 7], [-x - b, 0, h / 2]], [[4, 5, 6, 7], [0, 0, h + b]]]
  for (const [q, c] of sides) { const mid = m.add(c); q.forEach((i, n) => m.tri(mid, v[i], v[q[(n + 1) % 4]])) }
  m.center = [0, 0, h / 2]
  return m
}
function pyramid(LP: any, w: number, d: number, h: number, mat: any, seed: number) {
  const m = new LP.Mesh(mat, seed), x = w / 2, y = d / 2, v = [[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0]].map(p => m.add(p)), top = m.add([0, 0, h])
  v.forEach((a, i) => m.tri(a, v[(i + 1) % 4], top))
  m.center = [0, 0, h * .3]
  return m
}
/** גזרה של עיגול שעומד מולנו, בעובי d */
function wedge(LP: any, r: number, d: number, from: number, to: number, mat: any, seed: number) {
  const m = new LP.Mesh(mat, seed), n = 4, pts = [[0, 0], ...Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [Math.cos(a) * r, Math.sin(a) * r] })]
  const front = pts.map(([x, z]) => m.add([x, -d / 2, z])), back = pts.map(([x, z]) => m.add([x, d / 2, z]))
  for (let i = 1; i <= n; i++) m.tri(front[0], front[i], front[i + 1])
  pts.forEach((_, i) => { const j = (i + 1) % pts.length; m.tri(front[i], front[j], back[j]); m.tri(front[i], back[j], back[i]) })
  const a = (from + to) / 2
  m.center = [Math.cos(a) * r * .55, 0, Math.sin(a) * r * .55]
  return m
}
/** עיגול עומד שפונה אלינו, המרכז שלו בגובה z */
const dial = (LP: any, r: number, y: number, t: number, z: number, mat: any, seed: number) =>
  LP.cylinder(12, .94, mat, seed).map((p: number[]) => [p[0] * r, y - p[2] * t, p[1] * r + z])

type Build = (LP: any, S: number) => any[]
/** S = הגובה בערך. סדר הרשימה הוא סדר הציור: מהרחוק לקרוב ומלמטה למעלה */
const BUILD: Record<Domain, Build> = {
  // מספרים: עמודת קוביות וליד קוביות בודדות, כמו עשרת ויחידות
  num: (LP, S) => {
    const c = S * .235, { mat } = LP, cube = (x: number, y: number, z: number, m: any, turn: number, i: number) => box(LP, c, c, c, m, 11 + i).rotZ(turn).move(x, y, z)
    return [
      ...[mat.teal, mat.towerBlue, mat.violet, mat.basket].map((m, i) => cube(-c * .5, 0, i * c, m, [.12, -.14, .1, -.2][i], i)),
      cube(c * .85, -c * .2, 0, mat.violet, -.16, 5), cube(c * .1, -c * 1.35, 0, mat.basket, .2, 6),
    ]
  },
  // פעולות: פלוס גדול וכפל קטן על בסיס אבן
  ops: (LP, S) => {
    const { mat } = LP, a = S * .24, L = S * .8, z = S * .1, d = S * .2, X = S * .44, x = S * .4
    const bar = (len: number, w: number, turn: number, i: number) => box(LP, len, d * .8, w, mat.towerBlue, 30 + i).move(0, 0, -w / 2).rotY(turn).move(x, -S * .06, z + X * .4)
    return [
      box(LP, S * 1.16, S * .36, z, mat.masonry, 21).move(S * .12, 0, 0),
      box(LP, a, d, L, mat.coral, 22).move(-S * .14, 0, z),
      box(LP, (L - a) / 2, d, a, mat.coral, 23).move(-S * .14 - (L + a) / 4, 0, z + (L - a) / 2), box(LP, (L - a) / 2, d, a, mat.coral, 24).move(-S * .14 + (L + a) / 4, 0, z + (L - a) / 2),
      bar(X, S * .13, Math.PI / 4, 1), bar(X, S * .13, -Math.PI / 4, 2),
    ]
  },
  // שברים: עיגול שלם מארבעה רבעים, ורבע אחד זז מהמקום
  frac: (LP, S) => {
    const { mat } = LP, r = S * .4, z = S * .52, q = Math.PI / 2
    return [
      box(LP, S * .5, S * .34, S * .12, mat.masonry, 41),
      ...[1, 2, 3].map(i => wedge(LP, r, S * .2, i * q + .03, (i + 1) * q - .03, mat.violet, 42 + i).move(0, 0, z)),
      wedge(LP, r, S * .2, .03, q - .03, mat.basket, 46).move(S * .1, -S * .02, z + S * .1),
    ]
  },
  // צורות: גליל עם כדור, פירמידה וקובייה
  geo: (LP, S) => {
    const { mat } = LP
    return [
      LP.cylinder(9, 1, mat.teal, 51).scale(S * .2, S * .2, S * .62).move(0, S * .14, 0),
      LP.icosphere(1, mat.coral, 52).scale(S * .18).move(0, S * .14, S * .8),
      pyramid(LP, S * .5, S * .42, S * .5, mat.basket, 53).rotZ(.16).move(-S * .3, -S * .1, 0),
      box(LP, S * .33, S * .32, S * .33, mat.violet, 54).rotZ(-.18).move(S * .3, -S * .12, 0),
    ]
  },
  // מדידות: מגדל שעון וסרגל עומד
  meas: (LP, S) => {
    const { mat } = LP, w = S * .4, h = S * .68, y = -S * .17, rx = S * .37
    return [
      box(LP, S * .52, S * .4, S * .08, mat.masonry, 61),
      box(LP, w, S * .32, h, mat.plaster, 62).move(0, 0, S * .06),
      pyramid(LP, S * .56, S * .46, S * .28, mat.roofBlue, 63).move(0, 0, h + S * .06),
      dial(LP, S * .165, y, S * .02, S * .54, mat.wood, 64), dial(LP, S * .135, y - S * .02, S * .015, S * .54, mat.officeWhite, 65),
      box(LP, S * .028, S * .01, S * .1, mat.dark, 66).move(0, y - S * .05, S * .54), box(LP, S * .075, S * .01, S * .028, mat.dark, 67).move(S * .03, y - S * .05, S * .526),
      box(LP, S * .13, S * .05, S * .66, mat.gold, 68).move(rx, -S * .1, 0),
      ...Array.from({ length: 6 }, (_, i) => box(LP, S * (i % 2 ? .05 : .08), S * .01, S * .018, mat.dark, 70 + i).move(rx - S * (i % 2 ? .035 : .02), -S * .14, S * (.08 + i * .1))),
    ]
  },
  // נתונים: עמודות של דיאגרמה
  data: (LP, S) => {
    const { mat } = LP, w = S * .2
    return [
      box(LP, S * 1.04, S * .34, S * .08, mat.masonry, 81),
      ...[[mat.teal, .4], [mat.basket, .72], [mat.violet, .54], [mat.towerBlue, .92]].map(([m, k], i) => box(LP, w, w, S * (k as number), m, 82 + i).move((i - 1.5) * S * .24, 0, S * .08)),
    ]
  },
}
const thing = (meshes: any[]) => ({ meshes, ordered: true, x: 0, y: 0, z: 0 })
export const domainArt = (LP: any, domain: Domain, size: number) => thing(BUILD[domain](LP, size))

/** דגל ליד הפורטל של אזור שכל הכוכבים בו הושגו */
export function flagArt(LP: any, S: number) {
  const cloth = new LP.Mesh(LP.mat.flag, 92), [a, b, c, d] = [[0, 0, S * .97], [0, 0, S * .55], [S * .34, 0, S * .86], [S * .34, 0, S * .66]].map(p => cloth.add(p)), mid = cloth.add([S * .17, -S * .05, S * .78])
  for (const [p, q] of [[a, b], [b, d], [d, c], [c, a]]) cloth.tri(mid, p, q)
  cloth.center = [S * .17, S, S * .76]
  return thing([LP.limb([0, 0, 0], [0, 0, S], S * .035, S * .028, LP.mat.wood, 91, 6), cloth])
}

/** שלוש אבנים בבסיס הפורטל, כדי שיעמוד על הקרקע */
export const portalStones = (LP: any, S: number) => thing([[-.34, .02, .24, 3], [.36, 0, .27, 8], [.12, -.14, .15, 5]].flatMap(([x, y, k, seed]) => LP.make.rock({ size: S * k, h: .7, seed, x: S * x, y: S * y }).meshes))
