// חלקים משותפים למפה של הקורס (WorldMap.tsx, mapBuildings.ts) ולאזורים של העולמות (components/worlds/)
import { tone } from '@/lib/shop/client'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

export type Box = { x0: number; y0: number; x1: number; y1: number }

/** דריכה על שביל עפר: חבטה נמוכה ורכה + רחש קצר (בכל צעד מעט אחרת) */
export function footstep(n: number) {
  const k = n % 2 ? 1 : .88
  tone(95 * k + Math.random() * 12, .09, 'sine', .07)
  tone(420 * k + Math.random() * 60, .035, 'triangle', .012, .005)
}

/** אור גבוה יותר לצל בלבד: צל קצר שנופל קצת הצידה ואחורה (באור של הספרייה הצל ארוך פי שלושה מהעצם) */
export function shadowCam(cam: any) {
  const [a, b, c] = cam.L, k = .45, n = Math.hypot(a * k, b * k, c)
  return { ...cam, L: [a * k / n, b * k / n, c / n] }
}

/** עצם שעומד לפני הדמות: תמונה שמצוירת פעם אחת */
export function itemPic(LP: any, svg: string, b: Box, s: number) {
  const cv = document.createElement('canvas'), k = s * Math.min(2, window.devicePixelRatio || 1)
  cv.width = Math.ceil((b.x1 - b.x0) * k); cv.height = Math.ceil((b.y1 - b.y0) * k)
  const c = cv.getContext('2d')!
  c.setTransform(k, 0, 0, k, -b.x0 * k, -b.y0 * k)
  LP.paintSvg(c, svg)
  return cv
}

/** הפורטל של הסיפור ושל משחק החלל (practices/portals.html) */
export const PORTAL = (
  <svg viewBox="-50 -80 100 160">
    <defs>
      <radialGradient id="m-pg"><stop offset="0" stopColor="#8b6cff" stopOpacity=".75" /><stop offset=".6" stopColor="#8b6cff" stopOpacity=".25" /><stop offset="1" stopColor="#8b6cff" stopOpacity="0" /></radialGradient>
      <radialGradient id="m-pi"><stop offset="0" stopColor="#090520" /><stop offset=".65" stopColor="#3e2f76" /><stop offset="1" stopColor="#8b6cff" /></radialGradient>
    </defs>
    <ellipse rx="50" ry="80" fill="url(#m-pg)" /><ellipse rx="30" ry="52" fill="url(#m-pi)" />
    <g transform="scale(.6,1)">
      <circle className="turn" r="52" fill="none" stroke="#c5b6ff" strokeWidth="7" strokeDasharray="34 20" strokeLinecap="round" />
      <circle className="turn back" r="40" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="4" strokeDasharray="14 26" strokeLinecap="round" />
    </g>
    <ellipse rx="31" ry="53" fill="none" stroke="#c5b6ff" strokeWidth="3.5" />
  </svg>
)
