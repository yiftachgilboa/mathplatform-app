// המטמון שנמצא בדרך (ה11): מטבע ויהלום מהספרייה שמסתובבים, הטיסה אל הארנק, ומה שעף מהעצם שחיפשו בו.
import { TILT } from '@/components/course/mapBuildings'
import { tone } from '@/lib/shop/client'
import type { Place } from '@/lib/worlds/places'
import type { Spot } from '@/lib/worlds/land'
import type { Prize } from '@/lib/worlds/treasure'
import { thingArt } from './placeArt'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

export const prizeArt = (LP: any, prize: Prize, rot: number) => (prize === 'gem' ? LP.make.gem({ size: 78, rot }) : LP.make.coin({ size: 90, rot }))

/** מספר הפריימים בסיבוב (גם ב-steps של ‎.a-prize ב-area.css), והגודל של כל אחד בפיקסלים */
const TURN = 20, PX = 96
const strips = new Map<Prize, string>()
/** סיבוב שלם כרצועת תמונות: מצויר פעם אחת, ו-CSS מחליף פריימים */
function strip(LP: any, prize: Prize) {
  let url = strips.get(prize)
  if (!url) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d')!, cam = LP.camera({ a: .2 })
    cv.width = PX * TURN; cv.height = PX
    const frames = Array.from({ length: TURN }, (_, i) => LP.facets(prizeArt(LP, prize, i / TURN * Math.PI * 2), cam)), b = LP.bounds(frames.flat()), k = (PX - 4) / Math.max(b.w, b.h)
    frames.forEach((list, i) => { c.setTransform(k, 0, 0, k, PX * (i + .5) - (b.x + b.w / 2) * k, PX / 2 - (b.y + b.h / 2) * k); LP.paintPolys(c, list) })
    strips.set(prize, url = `url(${cv.toDataURL()})`)
  }
  return url
}
/** מצייר מראש, כשהילד עוד עומד: הציור הראשון לוקח עשרות אלפיות שנייה, ובאמצע הליכה מרגישים אותו */
export const warmPrizes = (LP: any) => { strip(LP, 'coin'); strip(LP, 'gem') }
/** size = הגודל על המסך */
export function prizeEl(LP: any, prize: Prize, size: number) {
  const el = document.createElement('i')
  el.className = 'a-prize'
  el.style.cssText = `width:${size}px;height:${size}px;background-image:${strip(LP, prize)}`
  return el
}

const FLIGHT = 700
/** איפה רואים עכשיו את המטבעות: הכרטיס, הפס של הטלפון, או המונה של המסך המלא */
const PURSES = ['c-coins-desk', 'c-coins-phone', 'c-coins-full']
/** מהמקום שהמטמון נמצא בו על המסך אל הארנק. landed נקרא תמיד, גם בלי תנועה */
export function flyToPurse(el: HTMLElement, still: boolean, landed: () => void) {
  const from = el.getBoundingClientRect(), to = PURSES.map(id => document.getElementById(id)?.getBoundingClientRect()).find(r => r && r.width > 0)
  if (still || !to || !from.width) { el.remove(); landed(); return }
  document.body.append(el)
  const S = from.width, x0 = from.left, y0 = from.top, x1 = to.left + 21 - S / 2, y1 = to.top + to.height / 2 - S / 2
  el.style.cssText += `;position:fixed;left:0;top:0;width:${S}px;height:${S}px;margin:0;z-index:70`
  el.animate([
    { transform: `translate(${x0}px,${y0}px)` },
    { transform: `translate(${(x0 + x1) / 2}px,${Math.max(4, Math.min(y0, y1) - 40)}px) scale(1.1)`, offset: .45 },
    { transform: `translate(${x1}px,${y1}px) scale(${26 / S})` },
  ], { duration: FLIGHT, easing: 'ease-in-out', fill: 'both' })
  // שעון ולא onfinish: המספר עולה גם כשהלשונית ברקע
  setTimeout(() => { el.remove(); landed() }, FLIGHT)
}

/** העצם מתנער, ועפות ממנו כמה פאות בצבעים שלו */
export function rustle(LP: any, place: Place, spot: Spot, thing: HTMLElement | null, host: HTMLElement, sc: number, zIndex: number) {
  thing?.animate([{ rotate: '0deg' }, { rotate: '7deg' }, { rotate: '-6deg' }, { rotate: '3deg' }, { rotate: '0deg' }], { duration: 420, easing: 'ease-out' })
  const { t, h } = spot.parts[0], fills = LP.facets(thingArt(LP, place, t), LP.camera({ a: TILT })).map((f: any) => f.fill)
  for (let i = 0; i < 4; i++) {
    const bit = document.createElement('i'), side = i % 2 ? 1 : -1, far = side * (14 + Math.random() * 22) * sc, up = -(h + 14 + Math.random() * 22) * sc
    bit.className = 'a-bit'
    bit.style.cssText = `left:${spot.x * sc}px;top:${spot.y * sc}px;z-index:${zIndex};background:${fills[Math.floor(Math.random() * fills.length)]}`
    host.append(bit)
    bit.animate([
      { transform: `translate(0,${-h * .6 * sc}px) scale(.4)`, opacity: 1 },
      { transform: `translate(${far * .7}px,${up}px) rotate(${side * 120}deg)`, opacity: 1, offset: .4, easing: 'ease-in' },
      { transform: `translate(${far * 1.3}px,0) rotate(${side * 300}deg)`, opacity: 0 },
    ], { duration: 700 + i * 60, easing: 'ease-out', fill: 'both' }).onfinish = () => bit.remove()
  }
}

export const sounds = {
  rustle: () => [0, .06, .13].forEach((d, i) => tone(520 + i * 90 + Math.random() * 80, .05, 'triangle', .018, d)),
  coin: () => { tone(988, .09, 'triangle', .06); tone(1319, .28, 'triangle', .06, .08) },
  gem: () => [784, 1047, 1319, 1568].forEach((f, i) => tone(f, .26, 'triangle', .06, i * .09)),
  door: () => { tone(330, .09, 'triangle', .04); tone(440, .14, 'triangle', .04, .1); tone(1319, .3, 'sine', .03, .22) },
  land: () => tone(988, .1, 'triangle', .06),
}
