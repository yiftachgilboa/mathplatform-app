// ההליכה של הילד, משותפת לאזור (AreaScene.tsx) ולמפה (GradeMap.tsx): ציור הדמות, צעדים, פנייה וקפיצה בריצה.
import { TILT } from '@/components/course/mapBuildings'
import { frameOf, heroScale } from './areaArt'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

/** גובה הילד באזור, ביחידות העולם. המהירויות והצעדים כאן נמדדו לפיו, ובמפה הם קטנים יחד איתו */
export const HERO_H = 104
export const RUN = 330  // מהמהירות הזאת רצים
const HOP = 7           // בריצה הילד קופץ מצעד לצעד: כך הצעד הארוך נראה כמו ריצה ולא כמו החלקה
const CADENCE = 3       // מחזורי רגליים בשנייה, לכל היותר. מהר יותר נראה כמו רעד
/** כמה יחידות עוברים במחזור של הרגליים, וכמה שניות הוא נמשך בספרייה (LP.poses). הרגליים זזות לפי הדרך ולא לפי השעון */
const GAIT = { walk: { stride: 125, cycle: 1 / 1.5 }, run: { stride: 160, cycle: 1 / 2.4 } }

/** כמה מחזורים של הרגליים נוספים בדרך של moved. k = גודל הילד ביחס לאזור */
export const stepOf = (moved: number, speed: number, dt: number, k = 1) => Math.min(CADENCE * dt, moved / k / GAIT[speed / k > RUN ? 'run' : 'walk'].stride)
/** כמה גבוה הילד קופץ עכשיו */
export const hopOf = (gait: number, k = 1) => Math.abs(Math.sin(gait * 2 * Math.PI)) * HOP * k

/** פונים בהדרגה, מהצד הקצר, כדי שהדמות לא תקפוץ מזווית לזווית בעיקול */
export function turnTo(from: number, to: number, dt: number) {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)), a = from + d * (1 - Math.exp(-dt * 14))
  return Math.atan2(Math.sin(a), Math.cos(a))
}
/** הזווית של הדמות לכיוון ההליכה. הצידה עד 1.2 (מעבר לזה הפנים נעלמות), ולמעלה עם הגב אלינו */
export function facing(dx: number, dy: number) {
  const a = Math.atan2(dx, dy / Math.sin(TILT)), n = Math.abs(a)
  return Math.abs(dy) < Math.abs(dx) * .45 ? Math.sign(dx) * 1.2 : n > 1.2 && dy > 0 ? Math.sign(a) * 1.2 : a
}

/** מכין דמות בתוך host (‎.a-shadow ו-‎.a-body). h = גובה הילד ביחידות, sc = פיקסלים ליחידה. מה שחוזר מפעיל אותה, ומחזיר איך לעצור */
export function mounter(LP: any, h: number, sc: number) {
  const unit = heroScale(LP, h)
  return (host: HTMLElement, make: (p: any) => any, input: () => any, mind: any) => {
    const f = frameOf(LP, make({ pose: 'stand', t: 0, rot: 0 }), unit)
    const css = `left:${f.left * sc}px;top:${f.top * sc}px;width:${f.w * sc}px;height:${f.h * sc}px`
    const shadow = host.querySelector<SVGSVGElement>('.a-shadow')!, body = host.querySelector<HTMLElement>('.a-body')!
    shadow.setAttribute('viewBox', f.vb.join(' ')); shadow.innerHTML = f.shadow; shadow.style.cssText = css; body.style.cssText = css
    host.style.setProperty('--top', `${(f.top * sc).toFixed(1)}px`)
    return () => LP.perform(body, { vb: f.vb, a: TILT, fps: 22, cache: 240, make, input, mind }) as () => void
  }
}
/** הילד: עומד חי, או הולך לפי מה ש-now מחזירה */
export function heroIn(LP: any, mount: ReturnType<typeof mounter>, host: HTMLElement, look: () => any, state: () => { walking: boolean; running: boolean; gait: number; face: number; cheer?: boolean }) {
  const mind = LP.mind({}), q = (n: number, s: number) => Math.round(n / s) * s
  return mount(host, p => LP.hero(look(), { size: 100, ...p }), () => ({ idle: true }), (now: number, inp: any) => {
    const { walking, running, gait, face, cheer } = state(), p = mind(now, { ...inp, pose: cheer ? 'cheer' : undefined, rot: Math.max(-.6, Math.min(.6, face)) })
    if (walking) { const pose = running ? 'run' : 'walk'; return { ...p, pose, expression: 'happy', rot: q(face, .25), t: gait % 1 * GAIT[pose].cycle } }
    return { ...p, rot: q(p.rot, .1) }
  })
}
