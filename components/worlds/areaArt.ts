// הציור של אזור: הקרקע והיער פעם אחת על canvas (פרוסות), וכל מה שהילד יכול לעמוד לפניו או מאחוריו כתמונה קטנה משלו.
import { TILT } from '@/components/course/mapBuildings'
import { shadowCam, type Box } from '@/components/course/mapArt'
import { GAP, STEP, type Barrier, type Field, type P } from '@/lib/worlds/field'
import type { Place, Thing as Spec } from '@/lib/worlds/places'
import { matIn, placeKit, toneOf, widthOf, type RGB } from './placeArt'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

/** תמונה של עצם, ביחידות העולם ביחס לרגליים שלו */
export type Pic = { cv: HTMLCanvasElement; box: Box; shadow: string }
/** עצם במקום שלו. foot = העומק: מי שלמטה ממנו מצויר לפניו */
export type Thing = { pic: Pic; x: number; y: number; foot: number }
/** צבע אחד, או תמונה קטנה של צבעים שנמתחת על כל השטח (המפה: מעבר בין מקומות) */
export type Fill = string | { cv: HTMLCanvasElement; w: number; h: number }
type Patch = { x: number; y: number; rx: number; ry: number; rot: number; light: boolean }
/** השביל: משטח בחומר משלו, מוגבה מעט מעל הקרקע. bits = האבנים או הקרשים שעליו */
export type Road = { path: Path2D; width: number; top: Fill; edge: Fill; bits: { pts: P[]; light: boolean }[] }
export type Scenery = { flat: { pic: Pic; x: number; y: number }[]; live: Thing[]; road?: Road; patches: Patch[]; ground: Fill; shadow: string }

const SHADOW = '#1d2a10', SHADOW_A = .26
/** מחסום ממשיך עד כאן מתחת לחלון, כי רואים את הראש של מי שהרגליים שלו כבר בחוץ */
const BELOW = 100

export function picture(LP: any, obj: any, k: number, ground = true): Pic {
  const cam = LP.camera({ a: TILT }), list = LP.facets(obj, cam), b = LP.bounds(list)
  const box = { x0: b.x - 2, y0: b.y - 2, x1: b.x + b.w + 2, y1: b.y + b.h + 2 }
  const cv = document.createElement('canvas')
  cv.width = Math.ceil((box.x1 - box.x0) * k); cv.height = Math.ceil((box.y1 - box.y0) * k)
  const c = cv.getContext('2d')!
  c.setTransform(k, 0, 0, k, -box.x0 * k, -box.y0 * k)
  LP.paintPolys(c, list)
  return { cv, box, shadow: ground ? LP.castShadow(obj, shadowCam(cam)) : '' }
}

/** עצם בגובה h על המסך */
export function sized(LP: any, mk: (size: number) => any, h: number) {
  return mk(100 * h / LP.bounds(LP.facets(mk(100), LP.camera({ a: TILT }))).h)
}

export const css = (c: RGB) => `rgb(${c.map(Math.round).join()})`

/** האבנים והקרשים לאורך השביל. at = נקודות צפופות לאורכו */
export function pave(at: P[], width: number, made: Place['path']['made'], rand: () => number): Road['bits'] {
  const bits: Road['bits'] = [], step = made === 'planks' ? 15 : 19
  let gone = 0, n = 0
  for (let i = 1; i < at.length; i++) {
    const a = at[i - 1], b = at[i], len = Math.hypot(b.x - a.x, b.y - a.y)
    gone += len
    if (gone < step || !len) continue
    gone -= step; n++
    const u = { x: (b.x - a.x) / len, y: (b.y - a.y) / len }, to = (along: number, side: number): P => ({ x: b.x + u.x * along - u.y * side, y: b.y + u.y * along + u.x * side })
    const W = width / 2
    if (made === 'planks') bits.push({ light: n % 2 === 0, pts: [to(-6, -W + 1), to(6, -W + 1), to(6, W - 1), to(-6, W - 1)] })
    // שתי אבנים שטוחות בכל שורה, לסירוגין גדולה וקטנה
    else for (const [mid, r] of n % 2 ? [[-W * .4, W * .44], [W * .5, W * .32]] : [[-W * .52, W * .3], [W * .36, W * .46]]) {
      bits.push({ light: rand() < .6, pts: Array.from({ length: 6 }, (_, j) => { const t = (j + rand() * .5) / 6 * 6.283; return to(Math.cos(t) * 8, mid + Math.sin(t) * r) }) })
    }
  }
  return bits
}

/** @param H גובה החלון ביחידות העולם. k = פיקסלים ליחידה */
export function scenery(LP: any, f: Field, H: number, place: Place, k: number, seed: number): Scenery {
  const rand = LP.rng(seed * 97 + 5), kit = placeKit(LP, place, k), any = (n: number) => Math.floor(rand() * n)
  const BIG = 1.36   // העצמים באזור גדולים מאשר במפה, כמו הילד
  const pic = (t: Spec, h = t.h) => kit.pic(t, any(3) * 7 + 3, Math.round(h * BIG))
  const { tall, bunch, low } = place

  const flat: Scenery['flat'] = [], live: Thing[] = []
  const stand = (p: Pic, x: number, y: number) => live.push({ pic: p, x, y, foot: y })
  const river = (b: Barrier) => place.blocks[b.kind].as === 'river'
  // בלי עצים על הנחל, וגם לא משמאלו: הצל נופל ימינה
  const wet = (x: number) => f.barriers.some(b => river(b) && x > b.x - 118 && x < b.x + 66)

  // מעל הרצועה: חורשות של מין אחד, צפוף ככל שמתרחקים, וציון הדרך של המקום בין שתי הדמויות הראשונות ועוד אחד בהמשך
  const back: Scenery['flat'] = [], marks = f.barriers.map((b, i) => ({ x: b.x + STEP * .5, i })).filter(({ x, i }) => i % 4 === (seed % 2) && !wet(x))
  for (const { x } of marks) back.push({ pic: kit.pic(place.landmark, 3, Math.round(place.landmark.h * 1.3)), x, y: f.top - 26 })
  for (let y = -10; y < f.top - 24; y += 24) for (let x = -20 + (y % 48 ? 22 : 0); x < f.length + 30; x += 44) {
    const px = x + (rand() - .5) * 26, py = Math.min(f.top - 26, y + (rand() - .5) * 14), edge = py > f.top - 60
    if (wet(px) || rand() > place.dense * (edge ? 1 : 1.6) || marks.some(m => Math.abs(m.x - px) < 118 && py > f.top - 165)) continue
    const t = tall[tall.length > 1 && Math.sin(px / 210 + seed) > .25 ? 1 : 0]
    back.push({ pic: pic(t, edge ? t.h * .92 : t.h), x: px, y: py })
  }
  // בשולים: אחד בודד, ואשכול
  f.barriers.forEach((b, i) => {
    const x = b.x + STEP * (.4 + rand() * .2), t = bunch.at(-1)!
    if (marks.some(m => m.i === i)) return
    if (i % 2) back.push({ pic: pic(low[any(low.length)]), x, y: f.top - 14 })
    for (let n = 0; n < 3; n++) back.push({ pic: pic(t, n === 1 ? t.h * 1.1 : t.h * .8), x: x - 74 + n * 24, y: f.top - 16 + n * 3 })
  })
  flat.push(...back.sort((a, b) => a.y - b.y))

  // המחסומים: מלמעלה ועד מתחת לחלון, חוץ מהמעבר
  const end = H + BELOW
  for (const b of f.barriers) barrier(b)
  function barrier(b: Barrier) {
    const up = b.gap - GAP - 4, down = b.gap + GAP, block = place.blocks[b.kind]
    if (block.as === 'river') {
      const len = (end + 260) / 2 / Math.sin(TILT), water = LP.make.water({ rx: 44, ry: len, seed: 3 })
      water.meshes[0].mat = matIn(LP, place, block.mat ?? 'water')
      flat.unshift({ pic: picture(LP, water, k, false), x: b.x, y: end / 2 })
      // הגשר נמתח לעומק המעבר. המעקה הקדמי מצויר לפני מי שעובר
      const make = (front: boolean) => {
        const o = LP.make.bridge({ length: 128, width: 84, planks: 9, arch: 5, seed: 2 })
        o.meshes = o.meshes.filter((m: any) => m.v.every((p: number[]) => p[1] < -30) === front)
        o.meshes.forEach((m: any) => m.scale(1, 2 * (GAP + 8) / 84 / Math.sin(TILT), 1))
        return o
      }
      live.push({ pic: picture(LP, make(false), k, false), x: b.x, y: b.gap, foot: -1 })
      live.push({ pic: picture(LP, make(true), k, false), x: b.x, y: b.gap, foot: down + 4 })
      return
    }
    if (block.as === 'fence') {
      // זיגזג: גדר שנמשכת ישר לעומק נראית מכאן כמו עמוד אחד
      const DX = 34, DY = 40, side = [false, true].map(right => picture(LP, LP.make.fence({ length: Math.hypot(DX, DY / Math.sin(TILT)), posts: 3, height: 50, rot: Math.atan2(DY / Math.sin(TILT), right ? -DX : DX), seed: 2 }), k))
      const piece = (y0: number, right: boolean) => live.push({ pic: side[+right], x: b.x, y: y0 + DY / 2, foot: y0 + DY })
      for (let y = up - DY, i = 0; y > f.top - 60; y -= DY, i++) piece(y, i % 2 === 0)
      for (let y = down + 4, i = 0; y < end; y += DY, i++) piece(y, i % 2 === 1)
      return
    }
    // שורה צפופה, זיגזג קל. ליד המעבר נמוך, כדי שיראו מי עומד בו
    const { near, far } = block, tallGap = far.h > 50 ? 130 : 60
    let n = 0
    const put = (y: number, close: boolean) => {
      const x = b.x + (n++ % 2 ? 11 : -11) + (rand() - .5) * 8, t = close ? near : far
      stand(pic(t), x, y)
      if (widthOf(t) < 34) stand(pic(t, t.h * .85), x - 26 * Math.sign(x - b.x), y + 5)   // עצם צר: שניים זה ליד זה
    }
    for (let y = up; y > f.top - 30; y -= 24) put(y, up - y < 50)
    for (let y = down + 27; y < end; y += 24) put(y, y - down < tallGap)
  }

  // אשכולות בשטח הפתוח: אחד גדול והשאר קטנים, רחוק מהשביל
  for (let i = 0; i <= f.barriers.length; i++) {
    const x0 = (f.barriers[i]?.x ?? f.portal.x + 40) - STEP / 2
    for (const [dx, k2] of [[-40 + rand() * 40, .1 + rand() * .12], [10 + rand() * 40, .84 + rand() * .12]]) {
      const cy = f.top + (f.bottom - f.top) * k2, t = bunch[0]
      for (let n = 0; n < 4; n++) { const a = rand() * 6.283, d = n ? 12 + rand() * 15 : 0; stand(pic(t, n ? t.h * .7 : t.h), x0 + dx + Math.cos(a) * d, cy + Math.sin(a) * d * .5) }
    }
  }

  // השביל: עובר בכל המעברים ונגמר בפורטל
  const path = new Path2D(), at: P[] = [], stops = [{ x: -60, y: f.barriers[0].gap }, ...f.barriers.map(b => ({ x: b.x, y: b.gap })), f.portal]
  path.moveTo(stops[0].x, stops[0].y)
  stops.slice(1).forEach((p, i) => {
    const q = stops[i], m = (p.x - q.x) / 2
    path.bezierCurveTo(q.x + m, q.y, p.x - m, p.y, p.x, p.y)
    for (let n = 0; n < 90; n++) { const t = n / 90, u = 1 - t; at.push({ x: u ** 3 * q.x + 3 * u * u * t * (q.x + m) + 3 * u * t * t * (p.x - m) + t ** 3 * p.x, y: (u ** 3 + 3 * u * u * t) * q.y + (3 * u * t * t + t ** 3) * p.y }) }
  })
  const WIDTH = 44
  const road = { path, width: WIDTH, top: css(toneOf(LP, place, place.path.top)), edge: css(toneOf(LP, place, place.path.edge)), bits: pave(at, WIDTH, place.path.made, rand) }
  // כתמי אדמה רחבים ורכים
  const patches = Array.from({ length: Math.ceil(f.length / 190) + 6 }, (_, n) => n - 2).map(i => (
    { x: i * 190, y: end * (.42 + .2 * Math.sin(i * 2.3)), rx: 170, ry: 46 + 16 * Math.sin(i * 1.7), rot: .06 * Math.sin(i), light: i % 2 !== 0 }))
  return { flat, live, road, patches, ground: css(toneOf(LP, place, place.ground)), shadow: place.shadow }
}

/** פרוסה של הקרקע, מ-(x0, y0) ובגודל w על h: אדמה, כתמים, שביל, מים, צללים וצמחייה */
export function groundTile(s: Scenery, x0: number, y0: number, w: number, h: number, k: number): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k)
  const c = cv.getContext('2d')!, world = (q: CanvasRenderingContext2D) => q.setTransform(k, 0, 0, k, -x0 * k, -y0 * k)
  const cover = (q: CanvasRenderingContext2D, f: Fill) => {
    if (typeof f === 'string') { q.fillStyle = f; q.fillRect(x0 - 1, y0 - 1, w + 2, h + 2) } else { q.imageSmoothingQuality = 'high'; q.drawImage(f.cv, 0, 0, f.w, f.h) }
  }
  world(c)
  cover(c, s.ground)
  for (const p of s.patches) {
    c.globalAlpha = p.light ? .1 : .07; c.fillStyle = p.light ? '#fff' : s.shadow
    c.beginPath(); c.ellipse(p.x, p.y, p.rx, p.ry, p.rot, 0, 7); c.fill()
  }
  c.globalAlpha = 1
  /** שכבה אחת לשביל ולצללים, כדי שחפיפה לא תכהה פעמיים */
  const layer = document.createElement('canvas'); layer.width = cv.width; layer.height = cv.height
  const g = layer.getContext('2d')!
  const flush = (alpha: number) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = alpha; c.drawImage(layer, 0, 0); c.restore(); g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, layer.width, layer.height) }
  if (s.road) {
    const { path, width, top, edge, bits } = s.road
    for (const [fill, wide, dy] of [[edge, width + 6, 4], [top, width, 0]] as const) {
      world(g); g.translate(0, dy); g.lineWidth = wide; g.lineCap = g.lineJoin = 'round'; g.stroke(path)
      world(g); g.globalCompositeOperation = 'source-in'; cover(g, fill); flush(1)
    }
    for (const { pts, light } of bits) if (pts[0].x > x0 - 60 && pts[0].x < x0 + w + 60 && pts[0].y > y0 - 60 && pts[0].y < y0 + h + 60) {
      c.fillStyle = light ? 'rgba(255,255,255,.2)' : 'rgba(59,54,49,.13)'
      c.beginPath(); for (const p of pts) c.lineTo(p.x, p.y); c.fill()
    }
  }
  const seen = (t: { pic: Pic; x: number; y: number }) => t.x + t.pic.box.x1 + 60 > x0 && t.x + t.pic.box.x0 - 60 < x0 + w && t.y + t.pic.box.y1 + 60 > y0 && t.y + t.pic.box.y0 - 60 < y0 + h
  const put = (t: { pic: Pic; x: number; y: number }) => c.drawImage(t.pic.cv, t.x + t.pic.box.x0, t.y + t.pic.box.y0, t.pic.box.x1 - t.pic.box.x0, t.pic.box.y1 - t.pic.box.y0)
  const flat = s.flat.filter(seen)
  flat.filter(t => !t.pic.shadow).forEach(put)
  g.fillStyle = s.shadow
  for (const t of [...flat, ...s.live.filter(seen)]) {
    world(g); g.translate(t.x, t.y)
    for (const m of t.pic.shadow.matchAll(/points="([^"]+)"/g)) g.fill(new Path2D('M' + m[1].replace(/ /g, 'L') + 'Z'))
  }
  flush(SHADOW_A)
  layer.width = layer.height = 0
  flat.filter(t => t.pic.shadow).forEach(put)
  return cv
}

/** עצם חי: עותק של התמונה שלו כאלמנט, במקום ובעומק שלו */
export function thingEl(t: Thing, scale: number): HTMLCanvasElement {
  const { cv: src, box } = t.pic, cv = document.createElement('canvas')
  cv.width = src.width; cv.height = src.height
  cv.getContext('2d')!.drawImage(src, 0, 0)
  cv.style.cssText = `position:absolute;left:${((t.x + box.x0) * scale).toFixed(1)}px;top:${((t.y + box.y0) * scale).toFixed(1)}px;width:${((box.x1 - box.x0) * scale).toFixed(1)}px;height:${((box.y1 - box.y0) * scale).toFixed(1)}px;z-index:${depth(t.foot)}`
  return cv
}
export const depth = (y: number) => Math.max(1, Math.round(y * 4) + 10)

/** מסגרת הציור של דמות: מידות התנוחה העומדת. o = הרגליים, k = יחידות עולם ליחידת ספרייה */
export function frameOf(LP: any, obj: any, k: number) {
  const cam = LP.camera({ a: TILT }), b = LP.bounds(LP.facets(obj, cam)), vb = [b.x - 4, b.y - 4, b.w + 8, b.h + 8]
  return { vb, w: vb[2] * k, h: vb[3] * k, left: vb[0] * k, top: vb[1] * k, shadow: `<g fill="${SHADOW}" opacity="${SHADOW_A}">${LP.castShadow(obj, shadowCam(cam))}</g>` }
}
/** יחידות עולם ליחידת ספרייה: הילד בגובה h */
export const heroScale = (LP: any, h: number) => h / LP.bounds(LP.facets(LP.hero({}, { size: 100, pose: 'stand', t: 0 }), LP.camera({ a: TILT }))).h
