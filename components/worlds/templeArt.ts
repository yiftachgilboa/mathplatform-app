// המקדש שמופיע בדרך (ה13), מד הקסם וכדור הקסם שבראשו. המקדש הוא זה של הספרייה (stepTemple), בלי דקלים ועם החזית אלינו,
// והכדור מורכב מהחומרים שלה. הכדור עוד לא אושר. לצפייה: /worlds-test/art.
import { TILT } from '@/components/course/mapBuildings'
import { tone } from '@/lib/shop/client'
import type { P } from '@/lib/worlds/field'
import { TEMPLE } from '@/lib/worlds/land'
import { rng } from '@/lib/worlds/trail'
import { css, depth, pave, picture, release, type Pic } from './areaArt'
import type { RGB } from './placeArt'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

/** המידות של החזית, ביחידות העולם: שלוש מדרגות, והפתח בקיר שמאחורי העמודים. y = לעומק */
const STAIRS = 3, RISE = 13, RUN = 26, FLOOR = STAIRS * RISE, DOOR = { w: 70, h: 116, y: 104 }
const up = (y: number, z: number) => y * Math.sin(TILT) + z * Math.cos(TILT)
const ease = (t: number) => t * t * (3 - 2 * t)
/** כמה הילד למעלה בדרך מהקרקע (0) אל הפתח (1): מדרגה, מנוחה קצרה, ועוד מדרגה, כמו ביציאה מהחזרה הקצרה */
function climb(q: number): number {
  const at = Math.min(1, q / .72) * STAIRS, n = Math.min(STAIRS - 1, Math.floor(at)), step = up(RUN, RISE)
  return (n + ease(Math.min(1, (at - n) / .7))) * step + Math.max(0, (q - .72) / .28) * (up(DOOR.y, FLOOR) - STAIRS * step)
}

/** גוף עם n צלעות, ופאה אחת אל המצלמה. rings = [רדיוס, גובה] */
function prism(LP: any, n: number, rings: number[][], m: any, seed: number) {
  const mesh = new LP.Mesh(m, seed), R = rings.map(([r, z]) => LP.ring(mesh, n, { r, z, off: .5 }))
  for (let i = 1; i < R.length; i++) LP.stitch(mesh, R[i - 1], R[i])
  LP.fan(mesh, mesh.add([0, 0, rings[rings.length - 1][1]]), R[R.length - 1])
  return mesh
}

/**
 * המקדש (ה21), לפי מקדש המדרגות של הספרייה (stepTemple) ובאותו רוחב, אבל גבוה: במה עם שלוש מדרגות, קומת כניסה עם עמודים ופתח,
 * קומה שנייה, קומה עגולה, ועל הגג כדור הקסם של המד. tall = הגובה על המסך. במסך נמוך יורדות קומות, והפתח נשאר בגודל של הילד.
 */
export function templeArt(LP: any, tall = TEMPLE.tall) {
  const make = (extra: number) => {
    const { mat } = LP, L = mat.sandstoneLight, D = mat.sandstone, K = mat.stoneDark, S = mat.sandstoneShade, meshes: any[] = []
    let seed = 40, z = FLOOR
    const add = (m: any) => { meshes.push(m); return m }
    /** תיבה: x = האמצע, y = הפנים שלה, z = התחתית */
    const box = (x: number, y: number, z: number, w: number, d: number, h: number, m: any, top = 1) => add(prism(LP, 4, [[Math.SQRT1_2, 0], [Math.SQRT1_2 * top, 1]], m, seed++).scale(w, d, h).move(x, y + d / 2, z))
    const drum = (r: number, z: number, h: number, m: any, top = r) => add(prism(LP, 12, [[r, 0], [top, h]], m, seed++).move(0, MID, z))
    /** עמוד: בסיס, גוף וכותרת */
    const column = (x: number, y: number, z: number, h: number, w: number) => {
      box(x, y - w * .15, z, w * 1.35, w * 1.35, w * .4, D)
      add(prism(LP, 8, [[w * .52, 0], [w * .44, 1]], L, seed++).scale(1, 1, h - w * .8).move(x, y + w * .5, z + w * .4))
      box(x, y - w * .2, z + h - w * .42, w * 1.4, w * 1.4, w * .42, L)
    }
    const MID = 150
    // הבמה והמדרגות
    box(0, 54, 0, TEMPLE.w, 190, FLOOR * .45, D, .99)
    box(0, 62, FLOOR * .45, TEMPLE.w - 14, 176, FLOOR * .55, L, .99)
    for (let k = STAIRS - 1; k >= 0; k--) { box(0, k * RUN + 3, 0, 92, RUN, (k + 1) * RISE - 4, S); box(0, k * RUN, (k + 1) * RISE - 4, 98, RUN + 3, 4, L) }
    // קומת הכניסה
    const first = 134 + Math.max(0, extra - 118) * .15
    box(0, DOOR.y, z, 182, 92, first, S)
    for (const x of [-DOOR.w / 2 - 6, DOOR.w / 2 + 6]) box(x, DOOR.y - 3, z, 12, 6, DOOR.h + 2, mat.wood)
    box(0, DOOR.y - 1, z, DOOR.w, 4, DOOR.h, K)
    box(0, DOOR.y - 5, z + DOOR.h, DOOR.w + 34, 9, 13, L)
    for (const x of [-92, -62, 62, 92]) column(x, 76, z, first, 15)
    // משני הצדדים של המדרגות: אבן עם גביש
    for (const x of [-62, 62]) {
      box(x, 20, 0, 24, 46, 30, L, .96)
      box(x, 26, 30, 28, 30, 6, D)
      add(LP.icosphere(0, mat.violet, seed++).scale(9, 9, 17).move(x, 40, 54))
    }
    z += first
    const slab = (w: number, h: number, m: any) => { box(0, MID - w * .4, z, w, w * .8, h, m, .985); z += h }
    slab(214, 9, D); slab(204, 11, L)
    const eave = z
    slab(178, 9, D)
    // קומה שנייה, אם יש לה מקום
    const round = Math.min(46, extra), rest = (extra - round) - 20
    if (rest > 34) {
      const h = rest - Math.max(0, extra - 118) * .15
      box(0, MID - 52, z, 118, 104, h, K)
      for (let i = 0; i < 6; i++) column(-60 + i * 24, MID - 66, z, h, 10)
      z += h
      slab(158, 8, D); slab(148, 8, L); slab(122, 7, D)
    } else slab(148, 8, L)
    // מעל הפתח: משולש, ובו אבן קסם
    box(0, MID - 86, eave - 1, 128, 20, 5, D)
    const tri = add(new LP.Mesh(L, seed++)), y = MID - 88, [a, b, c, d, e, f] = [[-58, 0], [58, 0], [0, 44]].flatMap(([x, h]) => [[x, y, eave + h], [x, y + 30, eave + h]]).map(p => tri.add(p))
    for (const [i, j, k] of [[a, c, e], [a, e, f], [a, f, b], [c, d, f], [c, f, e]]) tri.tri(i, j, k)
    add(LP.icosphere(0, mat.violet, 9).scale(8, 4, 9).move(0, y - 3, eave + 17))
    // הקומה העגולה והגג
    if (round > 14) {
      drum(33, z, round, K)
      for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .38; add(prism(LP, 6, [[4, 0], [3.4, round]], L, seed++).move(Math.cos(a) * 40, MID + Math.sin(a) * 40, z)) }
      z += round
    }
    drum(50, z, 8, L); z += 8
    drum(45, z, 24, D, 27); z += 24
    drum(29, z, 5, L); z += 5
    drum(24, z, 15, D, 9); z += 15
    add(prism(LP, 8, [[10, 0], [6, 8]], mat.gold, seed++).move(0, MID, z)); z += 6
    add(LP.icosphere(1, mat.violet, 5).scale(17).move(0, MID, z + 15))
    return { meshes, ordered: true, x: 0, y: 0, z: 0 }
  }
  const high = (extra: number) => LP.bounds(LP.facets(make(extra), LP.camera({ a: TILT }))).h, low = high(0)
  if (tall <= low) { const o = make(0), s = tall / low; o.meshes.forEach(m => m.scale(s, s, s)); return { ...o, s } }
  let extra = tall - low
  for (let i = 0; i < 4; i++) extra += tall - high(extra)
  return { ...make(Math.max(0, extra)), s: 1 }
}
/** הדלת: לוח אבן אחד עם כוכב חרוט, בחוץ ובפנים. c = הצבע שלה, w ו-h = הגודל, והפינה ב-(0, 0). נגררת הצידה לתוך הקיר, כמו בחזרה הקצרה */
export function doorSvg(w: number, h: number, c: RGB): string {
  const to = (k: number) => css(c.map(v => (k > 0 ? v + (255 - v) * k : v * (1 + k))) as RGB), pg = (q: number[][], f: string, o = '') => `<polygon points="${q.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}" fill="${f}"${o}/>`
  const b = w * .07, mt = w * .58, mb = w * .43, R = Math.min(w * .34, h * .22), star = (r: number, dx: number) => Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8 - Math.PI / 2, q = r * (i % 2 ? .46 : i % 4 ? .7 : 1); return [w / 2 + dx + Math.cos(a) * q, h * .42 + dx + Math.sin(a) * q] })
  return pg([[0, 0], [mt, 0], [mb, h], [0, h]], to(.1)) + pg([[mt, 0], [w, 0], [w, h], [mb, h]], to(-.08))
    + pg([[0, 0], [b, b], [b, h], [0, h]], to(.32)) + pg([[w, 0], [w, h], [w - b, h], [w - b, b]], to(-.26)) + pg([[0, 0], [w, 0], [w - b, b], [b, b]], to(.42))
    + pg(star(R, w * .012), to(.45)) + pg(star(R, 0), to(-.42)) + pg(star(R * .5, 0), to(-.16))
}
/** כדור קסם על כן זהב */
export const orbArt = (LP: any) => {
  const { mat } = LP, ball = LP.icosphere(1, mat.violet, 5).scale(40).move(0, 0, 58)
  return { meshes: [LP.cylinder(8, .72, mat.gold, 1).scale(30, 30, 16), LP.cylinder(8, 1.25, mat.gold, 2).scale(20, 20, 10).move(0, 0, 14), ball], ordered: true, x: 0, y: 0, z: 0 }
}

/** הצבעים של הקסם, לפי הסדר שהם מתערבבים בו */
const HUES = ['violet', 'gemBlue', 'teal', 'gemGreen', 'gold', 'gemRed']
const hue = (LP: any, i: number, at: number): RGB => LP.mat[HUES[i % HUES.length]].stops[at]
export const magicColor = (LP: any, i: number) => css(hue(LP, i, 2))

/** הקסם שבמד: פס של פאות משולשות, שהצבע שלהן עובר מגוון לגוון. חוזר על עצמו פעמיים, כדי שיוכל לזרום */
const FACE = 11, EACH = 5
export const FLOW = FACE * EACH * HUES.length
export function flowSvg(LP: any, tall: boolean): string {
  const n = EACH * HUES.length, T = 18, at = (x: number, y: number) => (tall ? `${y},${x}` : `${x},${y}`), out: string[] = []
  for (let i = 0; i < n * 2; i++) for (const up of [0, 1]) {
    const k = i % n, x = i * FACE, a = hue(LP, Math.floor(k / EACH), up ? 2 : 1 + (k + 1) % 2), b = hue(LP, Math.floor(k / EACH) + 1, 2), t = (k % EACH + up * .5) / EACH, fill = css(a.map((v, j) => v + (b[j] - v) * t) as RGB)
    const pts = up ? [at(x, 0), at(x + FACE * 2, 0), at(x + FACE, T)] : [at(x - FACE, T), at(x + FACE, T), at(x, 0)]
    out.push(`<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${fill}" stroke-width=".6"/>`)
  }
  return `<svg viewBox="${tall ? `0 0 ${T} ${FLOW * 2}` : `0 0 ${FLOW * 2} ${T}`}" preserveAspectRatio="none">${out.join('')}</svg>`
}

let orb = ''
/** הכדור כתמונה, מצוירת פעם אחת */
export const orbUrl = (LP: any) => (orb ||= picture(LP, orbArt(LP), 2, false).cv.toDataURL())

// ---- המקדש בדרך ----
type Facet = { pts: number[][]; fill: string }
type Bit = { f: Facet; x: number; y: number; wait: number; turn: number; dx: number; dy: number; spin: number; magic: string }
const BITS = 260, PAD = 110, MS = 1900
let art: { k: number; tall: number; pic: Pic; bits: Bit[]; s: number } | null = null

/** התמונה, והפאות שמהן היא נבנית. מצוירים פעם אחת, כל עוד גודל המסך לא השתנה */
function card(LP: any, k: number, tall: number) {
  if (art?.k === k && art.tall === tall) return art
  forgetTemple()
  const obj = templeArt(LP, tall), pic = picture(LP, obj, k), all: { f: Facet; size: number }[] = LP.facets(obj, LP.camera({ a: TILT })).map((f: Facet) => ({ f, size: Math.abs(f.pts.reduce((s, p, i) => { const q = f.pts[(i + 1) % f.pts.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) / 2 }))
  all.sort((a, b) => b.size - a.size)
  const { y0, y1 } = pic.box
  const bits = all.slice(0, BITS).map(({ f }, i) => {
    const x = f.pts.reduce((s, p) => s + p[0], 0) / f.pts.length, y = f.pts.reduce((s, p) => s + p[1], 0) / f.pts.length
    return { f, x, y, wait: (y1 - y) / (y1 - y0) * .45 + Math.random() * .15, turn: Math.random() * 6.3, dx: 60 + Math.random() * 80, dy: 20 + Math.random() * 70, spin: (Math.random() - .5) * 8, magic: magicColor(LP, i) }
  }).sort((a, b) => a.y - b.y)
  return (art = { k, tall, pic, bits, s: obj.s })
}
/** משחרר את התמונה, ביציאה מהאזור */
export function forgetTemple() { if (art) release([art.pic.cv]); art = null }

/** השביל הקצר מהמדרגות אל השביל הראשי, באותו חומר. הקצה מוסתר בתוך השביל הראשי */
export type Way = { path: P[]; road: P[]; top: string; edge: string; made: 'stones' | 'planks' }
const WAY = 40, JOIN = 17
function wayOf(host: HTMLElement, { path, road, top, edge, made }: Way, scale: number, k: number): HTMLCanvasElement {
  const list = path.filter(p => !road.some(q => Math.hypot(p.x - q.x, p.y - q.y) < JOIN)), end = list[list.length - 1], at = [...list, { x: end.x, y: end.y - 26 }]
  const x0 = Math.min(...at.map(p => p.x)) - WAY, y0 = Math.min(...at.map(p => p.y)) - 6, w = Math.max(...at.map(p => p.x)) + WAY - x0, h = Math.max(...at.map(p => p.y)) + WAY - y0
  const cv = document.createElement('canvas'), c = cv.getContext('2d')!
  cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k)
  cv.style.cssText = `position:absolute;left:${(x0 * scale).toFixed(1)}px;top:${(y0 * scale).toFixed(1)}px;width:${(w * scale).toFixed(1)}px;height:${(h * scale).toFixed(1)}px;z-index:0`
  c.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); c.lineJoin = 'round'
  for (const [color, wide] of [[edge, WAY + 6], [top, WAY]] as const) { c.strokeStyle = color; c.lineWidth = wide; c.beginPath(); for (const p of at) c.lineTo(p.x, p.y); c.stroke() }
  for (const { pts, light } of pave(at, WAY, made, rng(7))) { c.fillStyle = light ? 'rgba(255,255,255,.2)' : 'rgba(59,54,49,.13)'; c.beginPath(); for (const p of pts) c.lineTo(p.x, p.y); c.fill() }
  host.append(cv)
  return cv
}

/**
 * מעמיד את המקדש. at = הנקודה שבאמצע החזית, scale = פיקסלים של המסך ליחידה, k = פיקסלים של הציור ליחידה.
 * appear: נבנה מחלקיקים. leave: מתפרק אליהם ומשתחרר. drop: נעלם מיד. door: פותח וסוגר את הדלת. climb: הגובה של הילד בדרך אל הפתח, 0 עד 1.
 */
export function standTemple(LP: any, host: HTMLElement, at: { x: number; y: number }, tall: number, way: Way, scale: number, k: number, appear: boolean, still: boolean, stood: () => void) {
  const { pic, bits, s } = card(LP, k, tall), { x0, y0, x1, y1 } = pic.box, oy = at.y + 5 - y1   // קצה המדרגות על הקו של המגרש
  const place = (into: HTMLElement, w: number, h: number, left: number, top: number, res: number) => {
    const cv = document.createElement('canvas')
    cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res)
    cv.style.cssText = `position:absolute;left:${((at.x + left) * scale).toFixed(1)}px;top:${((oy + top) * scale).toFixed(1)}px;width:${(w * scale).toFixed(1)}px;height:${(h * scale).toFixed(1)}px;z-index:${depth(at.y)}`
    into.append(cv)
    return cv
  }
  // הצל על הקרקע, המקדש מעליו, והדלת בתוך הפתח שלו
  const S = 90, body = document.createElement('div'), road = wayOf(host, way, scale, k)
  body.style.cssText = `position:absolute;left:0;top:0;z-index:${depth(at.y)}`
  host.append(body)
  const far = Math.max(x1, ...[...pic.shadow.matchAll(/([-\d.]+),[-\d.]+/g)].map(m => +m[1])), stone = place(body, far - x0 + S + 4, y1 - y0 + S, x0 - S, y0, k), c = stone.getContext('2d')!, layer = new Path2D()
  for (const m of pic.shadow.matchAll(/points="([^"]+)"/g)) layer.addPath(new Path2D('M' + m[1].replace(/ /g, 'L') + 'Z'))
  c.setTransform(k, 0, 0, k, (S - x0) * k, -y0 * k); c.fillStyle = 'rgba(29,42,16,.26)'; c.fill(layer)
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(pic.cv, Math.round(S * k), 0)
  const door = document.createElement('div'), dw = DOOR.w * s, dh = DOOR.h * Math.cos(TILT) * s
  door.className = 'a-slab'
  door.style.cssText = `left:${((at.x - dw / 2) * scale).toFixed(1)}px;top:${((oy - up(DOOR.y, FLOOR + DOOR.h) * s) * scale).toFixed(1)}px;width:${(dw * scale).toFixed(1)}px;height:${(dh * scale).toFixed(1)}px;z-index:${depth(at.y)}`
  door.innerHTML = `<svg viewBox="0 0 ${dw} ${dh}" preserveAspectRatio="none">${doorSvg(dw, dh, LP.mat.sandstoneShade.stops[1])}</svg>`
  body.append(door)

  let raf = 0, air: HTMLCanvasElement | null = null
  const calm = () => { cancelAnimationFrame(raf); if (air) release([air]); air = null }
  /** p מ-0 (באוויר) עד 1 (עומד) */
  const run = (from: number, to: number, done: () => void) => {
    calm()
    if (still) { for (const el of [body, road]) el.animate([{ opacity: from }, { opacity: to }], { duration: 400, fill: 'forwards' }); setTimeout(done, 400); return }
    const res = Math.min(k, scale * 1.5), w = x1 - x0 + PAD * 2, h = y1 - y0 + PAD * 2, t0 = performance.now()
    air = place(host, w, h, x0 - PAD, y0 - PAD * 1.5, res); air.style.zIndex = String(depth(at.y) + 1)
    const g = air.getContext('2d')!
    const step = (now: number) => {
      const q = Math.min(1, Math.max(0, (now - t0) / MS)), p = from + (to - from) * q
      body.style.opacity = String(Math.min(1, Math.max(0, (p - .78) / .16))); road.style.opacity = String(p)
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, air!.width, air!.height)
      for (const b of bits) {
        const t = Math.min(1, Math.max(0, (p * 1.25 - b.wait) / .5))
        if (!t || p > .96) continue
        const far = (1 - t) ** 2, a = b.turn + (1 - t) * 4, s = .35 + .65 * t
        g.setTransform(res, 0, 0, res, (b.x + Math.cos(a) * b.dx * far - x0 + PAD) * res, (b.y + (Math.sin(a) * b.dy - 40) * far - y0 + PAD * 1.5) * res)
        g.rotate(b.spin * far); g.scale(s, s)
        g.globalAlpha = Math.min(1, t * 5); g.fillStyle = t < .72 ? b.magic : b.f.fill
        g.beginPath(); for (const [x, y] of b.f.pts) g.lineTo(x - b.x, y - b.y); g.fill()
      }
      if (q < 1) raf = requestAnimationFrame(step)
      else { calm(); done() }
    }
    body.style.opacity = road.style.opacity = String(from)
    raf = requestAnimationFrame(step)
  }
  if (appear) run(0, 1, stood)
  const drop = () => { calm(); release([stone, road]); body.remove() }
  return { leave: () => run(1, 0, drop), drop, door: (open: boolean) => door.toggleAttribute('data-open', open), climb: (q: number) => climb(q) * s }
}

/** ניצוצות של קסם מהילד אל המד: אחד לכל שאלה. landed נקרא על כל אחד */
export function flyToMeter(LP: any, from: DOMRect, to: DOMRect, n: number, landed: (i: number) => void): number[] {
  return Array.from({ length: n }, (_, i) => {
    const el = document.createElement('i'), wait = i * 130, S = 30, x0 = from.left + from.width / 2 - S / 2, y0 = from.top - S / 2, x1 = to.left + to.width / 2 - S / 2, y1 = to.top + to.height / 2 - S / 2
    el.className = 'a-spark'; el.style.cssText = `width:${S}px;height:${S}px;background:${magicColor(LP, i)}`
    document.body.append(el)
    el.animate([
      { transform: `translate(${x0}px,${y0 + 24}px) scale(.2)`, opacity: 0 },
      { transform: `translate(${x0 + (i % 2 ? 26 : -26)}px,${y0 - 16}px) scale(1.15) rotate(60deg)`, opacity: 1, offset: .35 },
      { transform: `translate(${x1}px,${y1}px) scale(.6) rotate(240deg)`, opacity: 1 },
    ], { duration: 950, delay: wait, easing: 'ease-in-out', fill: 'both' })
    return window.setTimeout(() => { el.remove(); landed(i) }, wait + 950)
  })
}

export const magicSounds = {
  drop: (i: number) => { tone(784 * 2 ** (i / 6), .16, 'triangle', .05); tone(1568 * 2 ** (i / 6), .22, 'sine', .025, .05) },
  appear: () => [392, 494, 587, 784, 988, 1175, 1568].forEach((f, i) => tone(f, .5, 'triangle', .04, i * .2)),
  leave: () => [1568, 1175, 988, 784, 587, 392].forEach((f, i) => tone(f, .4, 'triangle', .035, i * .16)),
}
