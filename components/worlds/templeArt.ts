// המקדש שמופיע בדרך (ה13), מד הקסם וכדור הקסם שבראשו. המקדש הוא זה של הספרייה (stepTemple), בלי דקלים ועם החזית אלינו,
// והכדור מורכב מהחומרים שלה. הכדור עוד לא אושר. לצפייה: /worlds-test/art.
import { TILT } from '@/components/course/mapBuildings'
import { tone } from '@/lib/shop/client'
import { TEMPLE } from '@/lib/worlds/land'
import { css, depth, picture, release, sized, type Pic } from './areaArt'
import type { RGB } from './placeArt'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

/** המקדש, ועל הכיפה כדור הקסם של המד: כך הוא לא נראה כמו המקדש שעומד בנוף של הג׳ונגל */
export const templeArt = (LP: any) => sized(LP, size => {
  const o = LP.make.stepTemple({ size, seed: 3, plinth: false, palms: .01, turn: 0 })
  let top = [0, 0, 0]
  for (const m of o.meshes) for (const v of m.v) if (v[2] > top[2]) top = v
  return { ...o, meshes: [...o.meshes, LP.icosphere(1, LP.mat.violet, 5).scale(size * .075).move(top[0], top[1], top[2] + size * .05)] }
}, TEMPLE.tall)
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
let art: { k: number; pic: Pic; bits: Bit[] } | null = null

/** התמונה, והפאות שמהן היא נבנית. מצוירים פעם אחת, כל עוד גודל המסך לא השתנה */
function card(LP: any, k: number) {
  if (art?.k === k) return art
  forgetTemple()
  const obj = templeArt(LP), pic = picture(LP, obj, k), all: { f: Facet; size: number }[] = LP.facets(obj, LP.camera({ a: TILT })).map((f: Facet) => ({ f, size: Math.abs(f.pts.reduce((s, p, i) => { const q = f.pts[(i + 1) % f.pts.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) / 2 }))
  all.sort((a, b) => b.size - a.size)
  const { y0, y1 } = pic.box
  const bits = all.slice(0, BITS).map(({ f }, i) => {
    const x = f.pts.reduce((s, p) => s + p[0], 0) / f.pts.length, y = f.pts.reduce((s, p) => s + p[1], 0) / f.pts.length
    return { f, x, y, wait: (y1 - y) / (y1 - y0) * .45 + Math.random() * .15, turn: Math.random() * 6.3, dx: 60 + Math.random() * 80, dy: 20 + Math.random() * 70, spin: (Math.random() - .5) * 8, magic: magicColor(LP, i) }
  }).sort((a, b) => a.y - b.y)
  return (art = { k, pic, bits })
}
/** משחרר את התמונה, ביציאה מהאזור */
export function forgetTemple() { if (art) release([art.pic.cv]); art = null }

/**
 * מעמיד את המקדש. at = הנקודה שבאמצע החזית, scale = פיקסלים של המסך ליחידה, k = פיקסלים של הציור ליחידה.
 * appear: נבנה מחלקיקים. leave: מתפרק אליהם ומשתחרר. drop: נעלם מיד.
 */
export function standTemple(LP: any, host: HTMLElement, at: { x: number; y: number }, scale: number, k: number, appear: boolean, still: boolean, stood: () => void) {
  const { pic, bits } = card(LP, k), { x0, y0, x1, y1 } = pic.box, oy = at.y + 5 - y1   // קצה המדרגות על הקו של המגרש
  const place = (w: number, h: number, left: number, top: number, res: number) => {
    const cv = document.createElement('canvas')
    cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res)
    cv.style.cssText = `position:absolute;left:${((at.x + left) * scale).toFixed(1)}px;top:${((oy + top) * scale).toFixed(1)}px;width:${(w * scale).toFixed(1)}px;height:${(h * scale).toFixed(1)}px;z-index:${depth(at.y)}`
    host.append(cv)
    return cv
  }
  // הצל על הקרקע, והמקדש מעליו
  const S = 90, body = place(x1 - x0 + S * 2, y1 - y0 + S, x0 - S, y0, k), c = body.getContext('2d')!
  const layer = new Path2D()
  for (const m of pic.shadow.matchAll(/points="([^"]+)"/g)) layer.addPath(new Path2D('M' + m[1].replace(/ /g, 'L') + 'Z'))
  c.setTransform(k, 0, 0, k, (S - x0) * k, -y0 * k); c.fillStyle = 'rgba(29,42,16,.26)'; c.fill(layer)
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(pic.cv, Math.round(S * k), 0)

  let raf = 0, air: HTMLCanvasElement | null = null
  const calm = () => { cancelAnimationFrame(raf); if (air) release([air]); air = null }
  /** p מ-0 (באוויר) עד 1 (עומד) */
  const run = (from: number, to: number, done: () => void) => {
    calm()
    if (still) { body.animate([{ opacity: from }, { opacity: to }], { duration: 400, fill: 'forwards' }); setTimeout(done, 400); return }
    const res = Math.min(k, scale * 1.5), w = x1 - x0 + PAD * 2, h = y1 - y0 + PAD * 2, t0 = performance.now()
    air = place(w, h, x0 - PAD, y0 - PAD * 1.5, res); air.style.zIndex = String(depth(at.y) + 1)
    const g = air.getContext('2d')!
    const step = (now: number) => {
      const q = Math.min(1, Math.max(0, (now - t0) / MS)), p = from + (to - from) * q
      body.style.opacity = String(Math.min(1, Math.max(0, (p - .78) / .16)))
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
    body.style.opacity = String(from)
    raf = requestAnimationFrame(step)
  }
  if (appear) run(0, 1, stood)
  const drop = () => { calm(); release([body]) }
  return { leave: () => run(1, 0, drop), drop }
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
