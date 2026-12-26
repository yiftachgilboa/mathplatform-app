// הציור של אזור: הקרקע והיער פעם אחת על canvas (פרוסות), וכל מה שהילד יכול לעמוד לפניו או מאחוריו כתמונה קטנה משלו.
import { TILT } from '@/components/course/mapBuildings'
import { shadowCam, type Box } from '@/components/course/mapArt'
import { GAP, roadOf, type Barrier, type Field, type P } from '@/lib/worlds/field'
import { BIG, clearing, openLand, woods, type Spot } from '@/lib/worlds/land'
import { widthOf, type Place, type Thing as Spec } from '@/lib/worlds/places'
import { rng } from '@/lib/worlds/trail'
import { houseArt } from './houseArt'
import { matIn, placeKit, toneOf, type RGB } from './placeArt'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

/** תמונה של עצם, ביחידות העולם ביחס לרגליים שלו */
export type Pic = { cv: HTMLCanvasElement; box: Box; shadow: string }
/** עצם במקום שלו. foot = העומק: מי שלמטה ממנו מצויר לפניו */
export type Thing = { pic: Pic; x: number; y: number; foot: number }
/** צבע אחד, או תמונה קטנה של צבעים שנמתחת על כל השטח (המפה: מעבר בין מקומות) */
export type Fill = string | { cv: HTMLCanvasElement; w: number; h: number }
type Patch = { x: number; y: number; rx: number; ry: number; rot: number; light: boolean }
/** השביל: משטח בחומר משלו, מוגבה מעט מעל הקרקע. bits = האבנים או הקרשים שעליו. stones = אבנים בודדות של שבילון, באותו חומר */
export type Road = { /** בלעדיו: רק stones */ path?: Path2D; width: number; top: Fill; edge: Fill; bits: { pts: P[]; light: boolean }[]; stones?: P[][] }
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
  return { cv, box, shadow: ground ? LP.castShadow({ ...obj, meshes: obj.casts ?? obj.meshes }, shadowCam(cam)) : '' }
}

const old: HTMLCanvasElement[] = []
let sweeping = 0
const sweep = () => {
  const t0 = performance.now()
  while (old.length && performance.now() - t0 < 4) { const cv = old.pop()!; cv.width = cv.height = 0 }
  sweeping = old.length ? window.setTimeout(sweep, 16) : 0
}
/** משחרר את הזיכרון של תמונות שיצאו משימוש. ריקון של canvas לוקח כמה אלפיות שנייה, ולכן מעט בכל פעם, כדי שההליכה לא תיתקע */
export function release(list: Iterable<HTMLCanvasElement>) {
  for (const cv of list) { cv.remove(); old.push(cv) }
  sweeping ||= window.setTimeout(sweep, 16)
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

/** אבן מדרך של שבילון. side = כמה היא זזה מהקו, לסירוגין מצד לצד */
export const pebble = (p: P, n: number, side = 1): P[] => Array.from({ length: 7 }, (_, j) => {
  const t = (j + .3 * Math.sin(n * 5 + j * 3)) / 7 * 6.283
  return { x: p.x + (n % 2 ? 4 : -4) * side + Math.cos(t) * 13, y: p.y + (n % 2 ? 2 : -2) * side + Math.sin(t) * 7.5 }
})

/** מה שמצויר כאלמנט אחד: עצם, או אשכול שלם */
export type Piece = { /** מציאה: כך הסצנה מוצאת את האלמנט שלה (data-find) */ id?: string; parts: Thing[]; foot: number }
/** קטע של הדרך: היער שמאחור (flat), מה שעומד ברצועה, והאבנים של השביל */
type Stretch = { flat: Thing[]; pieces: Piece[]; road: P[]; bits: Road['bits']; stones: P[][] }
const WIDTH = 44
/** עד כאן עצם וצל יכולים לבלוט מחוץ למקום שלהם */
const REACH = 260

/**
 * הנוף של אזור. דבר לא מצויר מראש: slice מחזיר פס אחד של העולם, והתמונות בו נבנות כשמשתמשים בהן.
 * @param H גובה החלון ביחידות העולם. k = פיקסלים ליחידה
 */
export function landscape(LP: any, f: Field, H: number, place: Place, k: number, seed: number) {
  const kit = placeKit(LP, place, k), pics = new Map<string, Pic>(), stretches = new Map<number, Stretch>()
  const once = (key: string, make: () => Pic) => { let p = pics.get(key); if (!p) { p = make(); pics.set(key, p) } return p }
  const grow = (t: Spec, h: number, v: number, x: number, y: number): Thing => ({ x, y, foot: y, get pic() { return kit.pic(t, v * 7 + 3, Math.round(h * BIG)) } })
  const still = (key: string, make: () => Pic, x: number, y: number, foot = y): Thing => ({ x, y, foot, get pic() { return once(key, make) } })
  const group = ({ id, x, y, parts }: Spot): Piece => ({ id, foot: y, parts: parts.map(p => grow(p.t, p.h, p.v, x + p.dx, y + p.dy)) })
  const end = H + BELOW

  /** מחסום: מלמעלה ועד מתחת לחלון, חוץ מהמעבר */
  function barrier(b: Barrier, i: number): { under: Thing[]; pieces: Piece[] } {
    const up = b.gap - GAP - 4, down = b.gap + GAP, block = place.blocks[b.kind], rand = rng(seed * 97 + i * 13 + 5), pieces: Piece[] = [], add = (...parts: Thing[]) => pieces.push({ parts, foot: parts[0].foot })
    if (block.as === 'river') {
      const water = () => { const o = LP.make.water({ rx: 44, ry: (end + 260) / 2 / Math.sin(TILT), seed: 3 }); o.meshes[0].mat = matIn(LP, place, block.mat ?? 'water'); return picture(LP, o, k, false) }
      // הגשר נמתח לעומק המעבר. המעקה הקדמי מצויר לפני מי שעובר
      const bridge = (front: boolean) => () => {
        const o = LP.make.bridge({ length: 128, width: 84, planks: 9, arch: 5, seed: 2 })
        o.meshes = o.meshes.filter((m: any) => m.v.every((p: number[]) => p[1] < -30) === front)
        o.meshes.forEach((m: any) => m.scale(1, 2 * (GAP + 8) / 84 / Math.sin(TILT), 1))
        return picture(LP, o, k, false)
      }
      add(still('bridge', bridge(false), b.x, b.gap, -1)); add(still('rail', bridge(true), b.x, b.gap, down + 4))
      return { under: [still('water', water, b.x, end / 2)], pieces }
    }
    if (block.as === 'fence') {
      // זיגזג: גדר שנמשכת ישר לעומק נראית מכאן כמו עמוד אחד
      const DX = 34, DY = 40
      const piece = (y0: number, right: boolean) => add(still('fence' + right, () => picture(LP, LP.make.fence({ length: Math.hypot(DX, DY / Math.sin(TILT)), posts: 3, height: 50, rot: Math.atan2(DY / Math.sin(TILT), right ? -DX : DX), seed: 2 }), k), b.x, y0 + DY / 2, y0 + DY))
      for (let y = up - DY, n = 0; y > f.top - 60; y -= DY, n++) piece(y, n % 2 === 0)
      for (let y = down + 4, n = 0; y < end; y += DY, n++) piece(y, n % 2 === 1)
      return { under: [], pieces }
    }
    // שורה צפופה, זיגזג קל. ליד המעבר נמוך, כדי שיראו מי עומד בו
    const { near, far } = block, tallGap = far.h > 50 ? 130 : 60
    let n = 0
    const put = (y: number, close: boolean) => {
      const x = b.x + (n++ % 2 ? 11 : -11) + (rand() - .5) * 8, t = close ? near : far, v = Math.floor(rand() * 3)
      add(grow(t, t.h, v, x, y), ...(widthOf(t) < 34 ? [grow(t, t.h * .85, (v + 1) % 3, x - 26 * Math.sign(x - b.x), y + 5)] : []))   // עצם צר: שניים זה ליד זה
    }
    for (let y = up; y > f.top - 30; y -= 24) put(y, up - y < 50)
    for (let y = down + 27; y < end; y += 24) put(y, y - down < tallGap)
    return { under: [], pieces }
  }

  const stretch = (i: number): Stretch => {
    let s = stretches.get(i)
    if (!s) {
      const road = roadOf(f, i), wall = f.barriers[i] ? barrier(f.barriers[i], i) : { under: [], pieces: [] }
      const home = f.houses.find(h => h.stretch === i), side = home?.path ?? clearing(f, i, place, seed)?.path ?? []
      // האבנים מתחילות מחוץ לשביל
      const stones = side.filter(p => !road.some(q => Math.hypot(p.x - q.x, p.y - q.y) < WIDTH * .8)).filter((_, n) => n % 3 === 0).map((p, n) => pebble(p, n))
      s = { flat: [...wall.under, ...woods(f, i, place, seed).flatMap(w => group(w).parts)], pieces: [...wall.pieces, ...(f.land[i] ?? openLand(f, i, place, seed)).map(group), ...(home ? [{ foot: home.y, parts: [still('house', () => picture(LP, houseArt(LP), k), home.x, home.y)] }] : [])], road, bits: pave(road, WIDTH, place.path.made, rng(seed * 61 + i)), stones }
      stretches.set(i, s)
    }
    return s
  }
  const startOf = (i: number) => (i ? f.barriers[i - 1].x : 0), endOf = (i: number) => f.barriers[i]?.x ?? f.length
  const ground = css(toneOf(LP, place, place.ground)), top = css(toneOf(LP, place, place.path.top)), edge = css(toneOf(LP, place, place.path.edge)), band = f.bottom - f.top

  return {
    ground,
    /** הפס x0 עד x1. pieces = מה שעומד בו. scene = לציור הקרקע שלו, כולל הצללים מהשכנים */
    slice(x0: number, x1: number): { scene: Scenery; pieces: Piece[] } {
      const near = (t: P) => t.x > x0 - REACH && t.x < x1 + REACH
      const here = Array.from({ length: f.barriers.length + 1 }, (_, i) => i).filter(i => endOf(i) > x0 - REACH && startOf(i) < x1 + REACH).map(stretch)
      const pieces = here.flatMap(s => s.pieces).filter(p => near(p.parts[0])), path = new Path2D()
      for (const { road } of here) road.forEach((p, n) => { if (n) path.lineTo(p.x, p.y); else path.moveTo(p.x, p.y) })
      // כתמי אדמה רחבים ורכים
      const patches: Patch[] = []
      for (let n = Math.floor((x0 - REACH) / 150); n * 150 < x1 + REACH; n++) patches.push({ x: n * 150, y: f.top + band * ((n * .618 + 9) % 1), rx: 170 + 50 * Math.sin(n), ry: 46 + 16 * Math.sin(n * 1.7), rot: .06 * Math.sin(n), light: n % 2 !== 0 })
      return {
        pieces: pieces.filter(p => p.parts[0].x >= x0 && p.parts[0].x < x1),
        scene: { flat: here.flatMap(s => s.flat).filter(near), live: pieces.flatMap(p => p.parts), road: { path, width: WIDTH, top, edge, bits: here.flatMap(s => s.bits), stones: here.flatMap(s => s.stones) }, patches, ground, shadow: place.shadow },
      }
    },
    /** מה שמחוץ ל-(x0, x1) נשכח, ומחושב שוב כשחוזרים אליו */
    forget(x0: number, x1: number) { for (const i of stretches.keys()) if (endOf(i) < x0 - REACH || startOf(i) > x1 + REACH) stretches.delete(i) },
    clear() { kit.clear(); release([...pics.values()].map(p => p.cv)); pics.clear(); stretches.clear() },
  }
}

const shadows = new WeakMap<Pic, Path2D[]>()
const shadowOf = (pic: Pic) => { let s = shadows.get(pic); if (!s) { s = [...pic.shadow.matchAll(/points="([^"]+)"/g)].map(m => new Path2D('M' + m[1].replace(/ /g, 'L') + 'Z')); shadows.set(pic, s) } return s }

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
    const { path, width, top, edge, bits, stones } = s.road
    if (path) for (const [fill, wide, dy] of [[edge, width + 6, 4], [top, width, 0]] as const) {
      world(g); g.translate(0, dy); g.lineWidth = wide; g.lineCap = g.lineJoin = 'round'; g.stroke(path)
      world(g); g.globalCompositeOperation = 'source-in'; cover(g, fill); flush(1)
    }
    if (stones?.length) for (const [fill, dy] of [[edge, 3], [top, 0]] as const) {
      world(g); g.translate(0, dy); g.fillStyle = '#000'; g.beginPath()
      for (const q of stones) { q.forEach((p, n) => (n ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.closePath() }
      g.fill(); world(g); g.globalCompositeOperation = 'source-in'; cover(g, fill); flush(1)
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
    for (const p of shadowOf(t.pic)) g.fill(p)
  }
  flush(SHADOW_A)
  layer.width = layer.height = 0
  flat.filter(t => t.pic.shadow).forEach(put)
  return cv
}

/** עצם או אשכול כאלמנט, במקום ובעומק שלו. k = פיקסלים ליחידה */
export function thingEl({ id, parts, foot }: Piece, scale: number, k: number): HTMLCanvasElement {
  const x0 = Math.min(...parts.map(t => t.x + t.pic.box.x0)), y0 = Math.min(...parts.map(t => t.y + t.pic.box.y0)), x1 = Math.max(...parts.map(t => t.x + t.pic.box.x1)), y1 = Math.max(...parts.map(t => t.y + t.pic.box.y1))
  const cv = document.createElement('canvas'), c = cv.getContext('2d')!
  cv.width = Math.ceil((x1 - x0) * k); cv.height = Math.ceil((y1 - y0) * k)
  for (const { pic, x, y } of parts) c.drawImage(pic.cv, Math.round((x + pic.box.x0 - x0) * k), Math.round((y + pic.box.y0 - y0) * k))
  cv.style.cssText = `position:absolute;left:${(x0 * scale).toFixed(1)}px;top:${(y0 * scale).toFixed(1)}px;width:${(cv.width / k * scale).toFixed(1)}px;height:${(cv.height / k * scale).toFixed(1)}px;z-index:${depth(foot)}`
  if (id) cv.dataset.find = id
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
