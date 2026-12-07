'use client'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Look } from '@/lib/shop/config'
import { worldOf } from '@/lib/course/path'
import { useArt } from './LowPoly'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

// ---------- הגאומטריה של המפה: שביל מתפתל שיורד למטה (הדמות הולכת אלינו, הפנים שלה תמיד מולנו) ----------
const W = 600          // רוחב המפה ביחידות svg
const GAP = 150        // המרחק בין תחנות
const TOP = 110
/** כמה תחנות קדימה ״בנויות״ (מעבר להן — ערפל) */
export const AHEAD = 2   // השחקן לא עובר מהר בין תחנות: שתיים קדימה מספיקות, והשאר ערפל
const px = (u: number) => W / 2 + 140 * Math.sin(u * .9 + .6)
const py = (u: number) => TOP + u * GAP
const roadX = (y: number) => px((y - TOP) / GAP)
const HERO_H = 46      // גובה הדמות במפה (עץ ≈ פי 2–3 ממנה)
const TILT = .3
const ROAD_W = 22      // שביל עדין
const CLEAR = ROAD_W / 2 + 5
const NS = 'http://www.w3.org/2000/svg'

/**
 * מה בונים סביב תחנה st (ביחידות svg): מלמעלה — מה שהמצלמה רואה כשהדמות עוד בתחנה הקודמת (תחילת ההליכה),
 * ולמטה — עד שהערפל מלא. H = גובה החלון.
 */
function geom(st: number, H: number) {
  const hi = st + AHEAD, fogY = py(hi) + GAP * .15
  const Y0 = py(st) - GAP - H * .34 - 40, Y1 = fogY + GAP * 2.2
  const lo = Math.max(0, Math.floor((Y0 - TOP) / GAP - .5))   // גם קטע שרק העצים שלו נכנסים מלמטה
  return { lo, hi, fogY, Y0, Y1, LH: Y1 - Y0 }
}

/** ערכת צבע של הספרייה (השם useTheme שלה מבלבל את בודק ה-hooks) */
const theme = (LP: any, name: string) => LP['useTheme'](name)

type Colors = { base: string; light: string; dark: string }

/** צבעי האדמה של עולם (מהביומה שלו בערכת הצבע שלו) */
function groundOf(LP: any, lessonId: string): Colors {
  const w = worldOf(lessonId)
  theme(LP, w.theme)
  const s = LP.biome(w.biome).top.stops
  theme(LP, 'day')
  return { base: LP.rgb2hex(s[2]), light: LP.rgb2hex(s[3] ?? s[2]), dark: LP.rgb2hex(s[1]) }
}

// ---------- רעש חלק: שדות של ״יער״ ו״סלעים״ שממשיכים מקטע לקטע, כך שאין חזרה ואין סימטריה בין הצדדים ----------
const hash = (a: number, b: number) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
const sm = (t: number) => t * t * (3 - 2 * t)
function noise(x: number, y: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi)
  const h = (a: number, b: number) => hash(a + s * 1013, b - s * 7919)
  const top = h(xi, yi) + (h(xi + 1, yi) - h(xi, yi)) * fx, bot = h(xi, yi + 1) + (h(xi + 1, yi + 1) - h(xi, yi + 1)) * fx
  return top + (bot - top) * fy
}
/** כמה יער בנקודה (שתי אוקטבות) */
const forestAt = (x: number, y: number) => noise(x / 160, y / 160, 1) * .75 + noise(x / 55, y / 55, 4) * .25
const rockAt = (x: number, y: number) => noise(x / 120 + 30, y / 120, 2) * .8 + noise(x / 40, y / 40, 5) * .2
/** סף היער לפי העולם: במדבר ובסלעים מעט עצים, ביער הרבה */
const FOREST_TH: Record<string, number> = { forest: .5, meadow: .57, hills: .56, ice: .56, webwood: .57, desert: .66, rocky: .64, crystal: .64 }

// ---------- אובייקט גדול לקטע (לא בכל קטע, ולא אותו סוג פעמיים ברצף): הר, אגם או מבנה ----------
type FeatKind = 'mountain' | 'lake' | 'landmark'
type Feat = { kind: FeatKind; x: number; y: number; rx: number; ry: number; side: number }
function rawKind(j: number): FeatKind | null {
  if (j < 1) return null
  const h = hash(j, 101)
  return h < .3 ? 'mountain' : h < .47 ? 'lake' : h < .7 ? 'landmark' : null
}
function featureAt(j: number): Feat | null {
  const kind = rawKind(j)
  if (!kind || rawKind(j - 1) === kind || rawKind(j - 2) === kind) return null
  const r = (n: number) => hash(j, 200 + n)
  const y = py(j) + (r(3) - .5) * 50
  const rx0 = roadX(y), open = rx0 < W / 2 ? 1 : -1       // הצד הרחב של השביל
  if (kind === 'mountain') {
    const side = r(1) < .8 ? open : -open
    // הבסיס מתחיל קצת אחרי השביל ונמשך אל מחוץ למפה
    let near = side > 0 ? -Infinity : Infinity
    for (let yy = y - 50; yy <= y + 50; yy += 10) near = side > 0 ? Math.max(near, roadX(yy)) : Math.min(near, roadX(yy))
    const inner = near + side * (CLEAR + 30), outer = side > 0 ? W + 90 : -90
    return { kind, x: (inner + outer) / 2, y, rx: Math.abs(outer - inner) / 2, ry: 34, side }
  }
  const edge = rx0 + open * CLEAR, span = open > 0 ? W - edge : edge
  if (kind === 'lake') {
    const rx = Math.min(95, 55 + r(2) * 40, span / 2 - 20)
    if (rx < 40) return null
    return { kind, x: edge + open * (rx + 18 + r(4) * Math.max(0, span - rx * 2 - 40)), y, rx, ry: rx * .42, side: open }
  }
  if (span < 150) return null
  return { kind, x: edge + open * (68 + r(4) * Math.min(40, span - 150)), y: py(j) + 12, rx: 58, ry: 28, side: open }
}
/** האם עצם (המלבן שלו על המסך, הרגליים ב-baseY) מסתיר חלק מהשביל שמאחוריו */
function coversRoad(b: Box, baseY: number, pad: number) {
  for (let y = b.y0; y < baseY - 2; y += 6) { const rx = roadX(y); if (b.x0 < rx + ROAD_W / 2 + pad && b.x1 > rx - ROAD_W / 2 - pad) return true }
  return false
}
const insideFeat = (f: Feat | null, x: number, y: number, pad = 0) => !!f && ((x - f.x) / (f.rx + pad)) ** 2 + ((y - f.y) / (f.ry + pad * .5)) ** 2 < 1

/** אור גבוה יותר לצל בלבד: צל קצר שנופל קצת הצידה ואחורה (באור של הספרייה הצל ארוך פי שלושה מהעצם) */
function shadowCam(cam: any) {
  const [a, b, c] = cam.L, k = .45, n = Math.hypot(a * k, b * k, c)
  return { ...cam, L: [a * k / n, b * k / n, c / n] }
}
type Box = { x0: number; y0: number; x1: number; y1: number }
type Item = { y: number; svg: string; box: Box }
type Seg = { flat: string; shadow: string; items: Item[] }


/**
 * הקישוטים של קטע אחד (מחצי תחנה לפני ועד חצי אחרי). פיזור על רשת עם רעש, לפי שדות רציפים:
 * יער צפוף עם קצוות פרועים, מסלעות, שטחים פתוחים עם פרחים בקבוצות קטנות — ובחלק מהקטעים הר, אגם או מבנה.
 * כל פריט נפרד (עם ה-y וה-box שלו): הסדר לפי עומק, ומה שעומד לפני הדמות/חיה מצויר שוב מעליה.
 */
const SP = 34
function segmentOf(LP: any, i: number, lessonId: string): Seg {
  const w = worldOf(lessonId), rand = LP.rng(i * 31 + 7)
  theme(LP, w.theme)
  const b = LP.biome(w.biome), tall = b.decor.filter((d: any) => d.tall), small = b.decor.filter((d: any) => !d.tall)
  const th = FOREST_TH[w.biome] ?? .52
  const stony = w.biome === 'desert' || w.biome === 'rocky' ? LP.mat.sandstone : undefined
  const rocky = stony ?? (w.biome === 'hills' ? LP.mat.sandstone : undefined)
  const pick = (list: any[]) => list[Math.floor(rand() * list.length)]
  const raw: { x: number; y: number; obj: any }[] = []
  let flat = '', shadow = ''
  const y0 = py(i - .5), y1 = py(i + .5)
  const feats = [featureAt(i - 1), featureAt(i), featureAt(i + 1)]
  const blocked = (x: number, y: number, pad: number) => feats.some(f => insideFeat(f, x, y, pad))
  const seed = () => Math.floor(rand() * 1e5)

  // האובייקט הגדול של הקטע
  const f = feats[1]
  if (f?.kind === 'mountain') {
    // רכס סלעים רחב ונמוך יחסית; זז החוצה עד שאינו מסתיר את השביל שמאחוריו
    const n = 3 + Math.floor(rand() * 2), h = 120 + rand() * 60
    const ridge = LP.make.ridge({ width: Math.max(150, f.rx * 1.4), h, count: n, seed: i + 3, snow: w.biome === 'ice' ? .55 : false, mat: rocky ?? LP.mat.stone })
    const bb = LP.bounds(LP.facets(ridge, LP.camera({ a: TILT, ox: 0, oy: 0 })))
    let x = f.x
    for (let k = 0; k < 30 && coversRoad({ x0: x + bb.x, x1: x + bb.x + bb.w, y0: f.y + bb.y, y1: f.y + bb.y + bb.h }, f.y, 10); k++) x += f.side * 8
    raw.push({ x, y: f.y, obj: ridge })
    // סלעים קטנים ועצים לרגלי ההר
    for (let k = 0; k < 4; k++) { const xx = x - f.side * (bb.w * .25 + rand() * bb.w * .2), yy = f.y + 14 + rand() * 30; if (Math.abs(xx - roadX(yy)) > CLEAR + 12) raw.push({ x: xx, y: yy, obj: LP.make.rock({ size: 14 + rand() * 24, h: .6 + rand() * .5, seed: seed(), mat: rocky ?? LP.mat.stone }) }) }
  } else if (f?.kind === 'lake') {
    flat += LP.draw(LP.make.water({ rx: f.rx, ry: f.ry, seed: i + 1 }), LP.camera({ a: TILT, ox: f.x, oy: f.y }))
    // סלעים וצמחים על החוף
    for (let k = 0; k < 5; k++) {
      const a = rand() * 6.283, x = f.x + Math.cos(a) * (f.rx + 6), y = f.y + Math.sin(a) * (f.ry + 4)
      if (Math.abs(x - roadX(y)) < CLEAR + 10) continue
      if (rand() < .55) raw.push({ x, y, obj: LP.make.rock({ size: 16 + rand() * 26, h: .6 + rand() * .5, seed: seed(), ...(stony ? { mat: stony } : {}) }) })
      else if (small.length) { const d = pick(small); raw.push({ x, y, obj: d.make({ size: d.size * 62, seed: seed() }) }) }
    }
  } else if (f?.kind === 'landmark') {
    const [mk, opt] = w.landmark
    raw.push({ x: f.x, y: f.y, obj: LP.make[mk]({ size: mk === 'palm' ? 110 : 78, seed: i + 1, ...opt }) })
  }

  // פיזור: כל נקודת רשת שייכת לקטע שה-y שלה נופל בו
  for (let gy = Math.floor((y0 - SP) / SP); gy <= Math.ceil((y1 + SP) / SP); gy++) for (let gx = -1; gx <= Math.ceil(W / SP) + 1; gx++) {
    const x = gx * SP + (hash(gx, gy * 3 + 1) - .5) * SP * .95, y = gy * SP + (hash(gx * 5 + 2, gy) - .5) * SP * .95
    if (y < y0 || y >= y1 || x < -24 || x > W + 24) continue
    const d = Math.abs(x - roadX(y)), r = hash(gx * 7, gy * 11 + 3)
    const fo = forestAt(x, y)
    if (fo > th) {
      // יער: בפנים צפוף וגבוה, בקצה דליל ונמוך
      const inner = fo > th + .07
      if (r > (inner ? .66 : .3) || !tall.length || d < CLEAR + 14 || blocked(x, y, 10)) {
        if (!inner && small.length && d > CLEAR + 6 && r < .7 && !blocked(x, y, 4)) { const s = pick(small); raw.push({ x, y, obj: s.make({ size: s.size * 62, seed: seed() }) }) }
        continue
      }
      const t = pick(tall), k = inner ? .7 + Math.min(.25, (fo - th) * 1.5) + rand() * .14 : .55 + rand() * .14
      raw.push({ x, y, obj: t.make({ size: t.size * 54 * k, seed: seed() }) })
      continue
    }
    const ro = rockAt(x, y)
    if (ro > .67 && d > CLEAR + 8 && !blocked(x, y, 8)) {
      // מסלעה: גדולים במרכז, קטנים בשוליים
      if (r < .45) raw.push({ x, y, obj: LP.make.rock({ size: 12 + (ro - .67) * 300 * (.5 + rand() * .6), h: .55 + rand() * .6, seed: seed(), ...(stony ? { mat: stony } : {}) }) })
      continue
    }
    // פתוח: פרחים/שיחים בקבוצות קטנות, ובודדים מעט
    if (d < CLEAR + 4 || blocked(x, y, 4)) continue
    if (r > .93 && tall.length && d > CLEAR + 14) { const t = pick(tall); raw.push({ x, y, obj: t.make({ size: t.size * 54 * (.6 + rand() * .25), seed: seed() }) }); continue }   // עץ בודד בשטח פתוח
    if (!small.length) continue
    const clump = noise(x / 36, y / 36, 3) > .7
    if (r < (clump ? .7 : .025)) {
      const s = pick(small)
      for (let k = 0; k < (clump ? 2 : 1); k++) raw.push({ x: x + (rand() - .5) * 18, y: y + (rand() - .5) * 10, obj: s.make({ size: s.size * 62 * (.8 + rand() * .4), seed: seed() }) })
    }
  }

  const items: Item[] = []
  for (const it of raw.sort((a, c) => a.y - c.y)) {
    const cam = LP.camera({ a: TILT, ox: it.x, oy: it.y })
    const list = LP.facets(it.obj, cam)
    const bb = LP.bounds(list), box = { x0: bb.x, y0: bb.y, x1: bb.x + bb.w, y1: bb.y + bb.h }
    if (coversRoad(box, it.y, 4)) continue      // שום דבר לא עומד לפני השביל ומסתיר אותו (ואת הדמות שהולכת עליו)
    items.push({ y: it.y, svg: LP.polys(list), box })
    shadow += LP.castShadow(it.obj, shadowCam(cam))        // צל מוטל על הקרקע, לכיוון האור
  }
  theme(LP, 'day')
  return { flat, shadow, items }
}

/** כתמי אדמה בהירים (מראה low poly לאדמה) */
function patches(i: number, c: Colors): string {
  let seed = i * 9301 + 49297
  const r = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
  let out = ''
  for (let k = 0; k < 2; k++) {
    const cx = r() * W, cy = py(i) + (r() - .5) * GAP, rx = 70 + r() * 90, ry = 26 + r() * 22
    const pts = Array.from({ length: 6 }, (_, j) => { const t = j / 6 * 6.283 + r() * .4; return `${(cx + Math.cos(t) * rx).toFixed(0)},${(cy + Math.sin(t) * ry).toFixed(0)}` }).join(' ')
    out += `<polygon points="${pts}" fill="${k ? c.light : c.dark}" opacity="${k ? .45 : .18}"/>`
  }
  return out
}

/**
 * דמות מונפשת עם מטמון פריימים: כל צירוף (כיוון, תנוחה, שלב בצעד) נבנה פעם אחת, ואחר כך רק מחליפים נקודות בפוליגונים.
 * בניית הגוף התלת־ממדי בכל פריים הייתה רוב העומס של המפה.
 */
type Frame = { pts: string[]; fill: string[]; face: string }
// המטמון משותף לכל הצעדים: בלעדיו כל צעד בנה מחדש את כל פריימי ההליכה (קפיצה בקצב בתחילת כל הליכה)
const FRAMES = new Map<string, Frame>()
function frameOf(LP: any, key: string, make: () => any): Frame {
  let f = FRAMES.get(key)
  if (!f) {
    const cam = LP.camera({ a: TILT }), o = make(), list = LP.facets(o, cam)
    f = { pts: list.map((p: any) => p.pts.map((q: number[]) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')), fill: list.map((p: any) => p.fill), face: o.face ? LP.face(o, cam) : '' }
    if (key[0] === 'x') return f            // פריים חי (נפנוף, חגיגה) — לא נשמר
    if (FRAMES.size > 400) FRAMES.clear()
    FRAMES.set(key, f)
  }
  return f
}
function sprite(LP: any, el: SVGSVGElement) {
  const g = document.createElementNS(NS, 'g'), fg = document.createElementNS(NS, 'g')
  el.replaceChildren(g, fg)
  const pool: SVGPolygonElement[] = []
  let cur: Frame | null = null
  return (key: string, make: () => any) => {
    const f = frameOf(LP, key, make)
    if (f === cur) return
    cur = f
    for (let i = 0; i < Math.max(f.pts.length, pool.length); i++) {
      let p = pool[i]
      if (!p) { p = document.createElementNS(NS, 'polygon'); p.setAttribute('stroke-width', '.7'); p.setAttribute('stroke-linejoin', 'round'); g.appendChild(p); pool.push(p) }
      if (i >= f.pts.length) { p.setAttribute('points', ''); continue }
      p.setAttribute('points', f.pts[i]); p.setAttribute('fill', f.fill[i]); p.setAttribute('stroke', f.fill[i])
    }
    if (fg.innerHTML !== f.face) fg.innerHTML = f.face
  }
}
/** כמה פריימים בצעד של הדמות */
const STEP_FRAMES = 10
/** כיוון הדמות בהליכה (לאורך השביל), מעוגל כדי שהפריימים יישמרו במטמון */
const walkRot = (u: number) => {
  const a = Math.atan2(px(u + .02) - px(u), GAP * .02)
  return Math.round(Math.max(-1, Math.min(1, a * 1.6 + Math.sign(a) * .35)) / .25) * .25
}

/** הסדר בשכבה החיה: עצם עם y (רגליים) ואלמנט */
type Actor = { key: number; el: Element }

/** אלמנט svg קטן משלו בשכבה החיה: תזוזה = transform (בלי ציור מחדש), עומק = z-index */
type Put = (el: SVGSVGElement, x: number, y: number) => void
function spriteEl(root: HTMLElement, w: number, h: number, s: number, moving: boolean) {
  const el = document.createElementNS(NS, 'svg')
  el.setAttribute('overflow', 'visible')
  el.style.cssText = `position:absolute;left:0;top:0;width:${(w * s).toFixed(1)}px;height:${(h * s).toFixed(1)}px;overflow:visible${moving ? ';will-change:transform' : ''}`
  root.appendChild(el)
  return el
}

const overlap = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0

/** תחנה: משטח בצורת אליפסה (נראה כמו אבן שטוחה), עם המספר */
function nodeSvg(i: number, state: 'done' | 'cur' | 'next'): string {
  const x = px(i), y = py(i)
  const fill = state === 'done' ? '#6cc3a0' : state === 'cur' ? '#9ad8f2' : '#fbf7ea'
  const rim = state === 'done' ? '#3f9a78' : state === 'cur' ? '#5aaed6' : '#ddd3b6'
  return `<ellipse cx="${x}" cy="${y + 6}" rx="27" ry="12" fill="#000" opacity=".1"/><ellipse cx="${x}" cy="${y + 3.5}" rx="25" ry="11" fill="${rim}"/><ellipse cx="${x}" cy="${y}" rx="25" ry="11" fill="${fill}"/>`
    + (state !== 'cur' ? `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="500" font-family="Rubik, Arial, sans-serif" fill="${state === 'done' ? '#fff' : '#9a9178'}">${i + 1}</text>` : '')
}

/**
 * המפה של הילד: שביל שנבנה קדימה. כל תחנה שייכת לעולם (שיעור) שהיה כשהדמות הגיעה אליה; התחנות שלפניה — לעולם הנוכחי.
 * steps גדל ← הדמות הולכת לתחנה הבאה והמצלמה יורדת איתה; תחנה חדשה צצה מהערפל למטה.
 *
 * ביצועים: שלוש שכבות — קבועה (אדמה, שביל, עצמים: תמונה אחת על canvas, מצוירת פעם אחת לכל צעד, אחרי ההליכה),
 * חיה (הדמות והעצמים שעומדים לפניה, svg קטנים) ועליונה (ערפל, אזורי לחיצה). המצלמה זזה ב-transform של CSS.
 * אסור להחזיר את השכבה הקבועה ל-svg בדף: ~10 אלף אלמנטים תקעו את הדף גם בלי תנועה.
 */
export default function WorldMap({ steps, worlds, lessonId, look, cheer, label, paused = false, startLabel, onStart, hand = false, onArrive, onNext }: {
  steps: number
  /** השיעור של כל תחנה שכבר עברנו (worlds[steps] = התחנה הנוכחית) */
  worlds: string[]
  /** השיעור הנוכחי: התחנות שלפנינו שייכות לעולם שלו */
  lessonId: string
  look: Look
  /** הדמות חוגגת (עולם הושלם) */
  cheer?: boolean
  label: string
  /** פעילות פתוחה מעל המפה: בלי לולאת ציור */
  paused?: boolean
  /** לחיצה על התחנה הנוכחית (או על הדמות) = מתחילים את השלב */
  startLabel: string
  onStart?: () => void
  /** אצבע שמראה ללחוץ על התחנה הנוכחית */
  hand?: boolean
  /** הדמות סיימה ללכת לתחנה החדשה */
  onArrive?: () => void
  /** לבדיקה: לחיצה על התחנה הבאה = צעד (לראות את ההליכה והמפה) */
  onNext?: () => void
}) {
  const LP = useArt()
  const boxRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const liveRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 600, h: 450 })

  useLayoutEffect(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth || 600, h: el.clientHeight || 450 }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const H = W * size.h / size.w   // גובה החלון ביחידות svg
  const scale = size.w / W

  const worldFor = (st: number) => (i: number) => (i < worlds.length && i <= st ? worlds[i] : lessonId)
  const worldAt = worldFor(steps)
  const { lo, hi, fogY, Y0, Y1, LH } = geom(steps, H)
  const range = Array.from({ length: hi - lo + 1 }, (_, k) => lo + k)
  const vb = `0 ${Y0} ${W} ${LH}`

  // ---- אדמה וקישוטים (נבנים פעם אחת לכל תחנה ועולם) ----
  const cache = useRef(new Map<string, Seg>())
  const colors = useRef(new Map<string, Colors>())
  const colorOf = (id: string): Colors => {
    if (!LP) return { base: '#d9ecc4', light: '#eaf5dc', dark: '#bcd9a0' }
    let c = colors.current.get(id)
    if (!c) { c = groundOf(LP, id); colors.current.set(id, c) }
    return c
  }
  const segOf = (i: number, id: string): Seg => {
    if (!LP) return { flat: '', shadow: '', items: [] }
    const k = i + ':' + id
    let s = cache.current.get(k)
    if (s == null) { s = segmentOf(LP, i, id); cache.current.set(k, s) }
    return s
  }
  const segs = useMemo(() => range.map(i => ({ i, id: worldAt(i), ...segOf(i, worldAt(i)) })),
  // eslint-disable-next-line react-hooks/exhaustive-deps -- segOf / worldAt נגזרים מאלה
  [LP, lo, hi, steps, lessonId, worlds])


  // ---- המצלמה: transform על השכבות ----
  const pos = useRef(steps)          // איפה הדמות עכשיו (u)
  const cam = useRef<number | null>(null)
  const geo = useRef({ Y0, scale })
  const lastT = useRef('')
  const applyCam = () => {
    const el = worldRef.current
    if (!el || cam.current == null) return
    const tr = `translate3d(0,${((geo.current.Y0 - cam.current) * geo.current.scale).toFixed(2)}px,0)`
    if (tr !== lastT.current) { el.style.transform = tr; lastT.current = tr }
  }
  useLayoutEffect(() => {
    geo.current = { Y0, scale }
    if (cam.current == null) cam.current = py(steps) - H * .34
    applyCam()
  })

  // ---- הדמות, החיות והעצמים שלפניהן: לולאה אחת, בלי רינדור של React בכל פריים ----
  const lookRef = useRef(look)
  const cheerRef = useRef(!!cheer)
  const arriveRef = useRef(onArrive)
  useEffect(() => { lookRef.current = look; cheerRef.current = !!cheer; arriveRef.current = onArrive })

  useEffect(() => {
    const live = liveRef.current
    if (!LP || !live || paused) return
    live.replaceChildren()
    const sc = scale, Y = Y0
    const put: Put = (el, x, y) => { el.style.transform = `translate3d(${(x * sc).toFixed(1)}px,${((y - Y) * sc).toFixed(1)}px,0)` }
    // הטבעת סביב התחנה הנוכחית — תמיד מתחת לכל השאר
    const ringEl = spriteEl(live, 72, 34, sc, false)
    ringEl.setAttribute('viewBox', '-36 -17 72 34'); ringEl.style.zIndex = '0'
    // הפעימה על האלמנט עצמו (scale/opacity): הכרטיס הגרפי מזיז אותה בלי לצייר מחדש
    ringEl.innerHTML = '<ellipse cx="0" cy="0" rx="32" ry="14" fill="none" stroke="#fff" stroke-width="3"/>'
    ringEl.classList.add('m-ring')
    ringEl.style.left = ((px(steps) - 36) * sc).toFixed(1) + 'px'; ringEl.style.top = ((py(steps) - 17 - Y) * sc).toFixed(1) + 'px'   // בלי transform: ה-scale של הפעימה היה מכפיל אותו

    const b = LP.bounds(LP.facets(LP.hero({}, { size: 100, pose: 'stand', t: 0 }), LP.camera({ a: TILT })))
    const hvb = [b.x - 14, b.y - 16, b.w + 28, b.h + 20]
    const hw = HERO_H * hvb[2] / hvb[3]
    const hero = spriteEl(live, hw, HERO_H, sc, true)
    hero.setAttribute('viewBox', hvb.map(n => n.toFixed(1)).join(' '))
    const paint = sprite(LP, hero)
    // הצל של הדמות: אלמנט משלו מתחתיה, זז איתה
    const heroShadow = spriteEl(live, hw, HERO_H, sc, true)
    heroShadow.setAttribute('viewBox', hero.getAttribute('viewBox')!); heroShadow.style.zIndex = '1'
    heroShadow.innerHTML = `<g fill="#1d2a10" opacity=".26">${LP.castShadow(LP.hero(lookRef.current, { size: 100, pose: 'stand', t: 0 }), shadowCam(LP.camera({ a: TILT })))}</g>`
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches


    const t0 = performance.now()
    let raf = 0, last = 0, from = pos.current, walkStart = 0, wave = 0
    const target = steps
    if (still && from < target) setTimeout(() => arriveRef.current?.(), 0)
    if (from > target || still) from = target          // איפוס / בלי תנועה: קפיצה
    if (from < target) walkStart = t0 + 40
    const dur = Math.min(4, target - from) * 1300

    // העצמים שעומדים באזור של הדמות או של חיה: עותק שלהם בשכבה החיה, ממוין לפי עומק
    const heroArea: (Box & { foot: number })[] = []
    for (let u = Math.min(from, target) - .1; u <= target + .1; u += .08) heroArea.push({ x0: px(u) - hw / 2, x1: px(u) + hw / 2, y0: py(u) - HERO_H + 6, y1: py(u) + 6, foot: py(u) })
    const areas = heroArea
    const actors: Actor[] = [{ key: py(from), el: hero }]
    for (const s of segs) for (const it of s.items) {
      if (!areas.some(a => it.y > a.foot && overlap(a, it.box))) continue   // רק מה שיכול לעמוד לפני הדמות/החיה
      const bx = it.box, el = spriteEl(live, bx.x1 - bx.x0 + 4, bx.y1 - bx.y0 + 4, sc, false)
      el.setAttribute('viewBox', `${bx.x0 - 2} ${bx.y0 - 2} ${bx.x1 - bx.x0 + 4} ${bx.y1 - bx.y0 + 4}`)
      el.innerHTML = it.svg
      put(el, bx.x0 - 2, bx.y0 - 2)
      actors.push({ key: it.y, el })
    }
    const zs = new Map<Element, string>()
    const sort = () => {
      for (const a of actors) {
        const z = String(Math.round(a.key * 4) + 100000)
        if (zs.get(a.el) !== z) { zs.set(a.el, z); (a.el as SVGSVGElement).style.zIndex = z }
      }
    }

    const frame = (now: number) => {
      const t = (now - t0) / 1000
      let u = target, pose = 'stand', expression: string | undefined = 'happy'
      if (from < target) {
        const k = Math.max(0, Math.min(1, (now - walkStart) / dur))
        const e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
        u = from + (target - from) * e
        if (k > 0 && k < 1) pose = 'walk'
        if (k >= 1) { from = target; wave = now; arriveRef.current?.() }
      }
      if (cheerRef.current) { pose = 'cheer'; expression = 'joy' }
      else if (wave && now - wave < 1800) { pose = 'wave'; expression = 'joy' }
      pos.current = u
      const x = px(u), y = py(u)
      put(hero, x - hw / 2, y - HERO_H + 6); put(heroShadow, x - hw / 2, y - HERO_H + 6)
      actors[0].key = y + 4
      // המצלמה: הדמות בשליש העליון (השביל שלפניה — למטה)
      const goal = y - H * .34
      cam.current = cam.current == null || still ? goal : Math.abs(goal - cam.current) < .05 ? goal : cam.current + (goal - cam.current) * .12
      applyCam()
      if (now - last > 45) {
        last = now
        // הליכה ועמידה מהמטמון (שלב בצעד / בנשימה); נפנוף וחגיגה — חיים, הם קצרים
        const lk = JSON.stringify(lookRef.current)
        const live = pose !== 'walk' && pose !== 'stand'
        const fk = pose === 'walk' ? Math.floor(((t / (1 / 1.5)) % 1) * STEP_FRAMES) : pose === 'stand' ? Math.floor(((t * 2.2 / 6.283) % 1) * 6) : t.toFixed(2)
        // בהליכה הדמות פונה לכיוון השביל (שלושה רבעים): מלפנים תנועת הרגליים כמעט לא נראית, והיא נראית מחליקה
        const rot = pose === 'walk' ? walkRot(u) : 0
        paint(live ? 'x' + now : lk + pose + fk + expression + rot, () => LP.hero(lookRef.current, { size: 100, pose, t: pose === 'walk' ? +fk / STEP_FRAMES / 1.5 : pose === 'stand' ? +fk / 6 * 6.283 / 2.2 : t, rot, expression }))
        sort()
      }
      raf = requestAnimationFrame(frame)
    }
    sort()
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); live.replaceChildren() }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- worlds / lessonId / segs: נבנים מחדש עם הצעד
  }, [LP, steps, H, paused, segs, scale])

  // ---- הכנה מראש בזמן מת: הקטע הבא של המפה ופריימי ההליכה, כדי שהצעד הבא לא ייתקע ----
  useEffect(() => {
    if (!LP || paused) return
    const idle = (fn: () => void) => 'requestIdleCallback' in window
      ? (window as any).requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 600) as unknown as number
    const cancel = (h: number) => 'cancelIdleCallback' in window ? (window as any).cancelIdleCallback(h) : clearTimeout(h)
    const lk = JSON.stringify(look)
    const jobs: (() => void)[] = [() => segOf(hi + 1, worldAt(hi + 1))]
    const rots = new Set<number>()
    for (let u = steps; u <= steps + 1; u += .05) rots.add(walkRot(u))
    for (const rot of rots) for (let fk = 0; fk < STEP_FRAMES; fk++) jobs.push(() => frameOf(LP, lk + 'walk' + fk + 'happy' + rot, () => LP.hero(look, { size: 100, pose: 'walk', t: fk / STEP_FRAMES / 1.5, rot, expression: 'happy' })))
    let h = 0
    const next = () => { const job = jobs.shift(); if (!job) return; job(); h = idle(next) }
    h = idle(next)
    return () => cancel(h)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- segOf / worldAt נגזרים מאלה
  }, [LP, hi, steps, paused, look, lessonId, worlds])

  // ---- השכבה הקבועה: תמונה אחת על canvas לכל צעד ----
  // כשהשכבה הייתה svg בדף (~10 אלף אלמנטים) הדפדפן עבד עליה גם בלי תנועה, והכול נתקע.
  // הציור לוקח רגע, אז את התמונה של הצעד הבא מציירים מראש בזמן מת, והחלפה היא רק החלפת אלמנט (בלי ריצוד).
  const layerOf = (st: number) => {
    const g = geom(st, H), wAt = worldFor(st), q = (n: number) => +n.toFixed(1)
    const segsSt = Array.from({ length: g.hi - g.lo + 1 }, (_, k) => { const i = g.lo + k; return segOf(i, wAt(i)) })
    const bands: { y: number; h: number; fill: string; i: number; id: string }[] = []
    for (let i = Math.max(0, g.lo - 1); i <= g.hi + 3; i++) {
      const id = wAt(i)
      bands.push({ i, id, y: i === 0 ? -2000 : py(i - .5) - 3, h: i === 0 ? 2003 + py(.5) : GAP + 6, fill: colorOf(id).base })
    }
    const pts: string[] = []
    for (let u = Math.max(-3, g.lo - 1); u <= g.hi + .7; u += .05) pts.push(px(u).toFixed(1) + ',' + py(u).toFixed(1))
    const road = pts.join(' ')
    let out = '<defs>'
    bands.forEach((b, k) => { if (k > 0 && bands[k - 1].id !== b.id) out += `<linearGradient id="m-join${b.i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bands[k - 1].fill}"/><stop offset="1" stop-color="${b.fill}"/></linearGradient>` })
    out += '</defs>'
    for (const b of bands) out += `<rect x="-10" y="${q(b.y)}" width="${W + 20}" height="${q(b.h)}" fill="${b.fill}"/>`
    bands.forEach((b, k) => { if (k > 0 && bands[k - 1].id !== b.id) out += `<rect x="-10" y="${q(b.y - GAP * .6)}" width="${W + 20}" height="${GAP * 1.2}" fill="url(#m-join${b.i})"/>` })
    for (const b of bands) out += patches(b.i, colorOf(b.id))
    for (const sg of segsSt) out += sg.flat
    const line = (extra: string) => `<polyline points="${road}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
    out += line(`stroke="#000" stroke-opacity=".07" stroke-width="${ROAD_W + 4}" transform="translate(0 3)"`)
    out += line(`stroke="#e6d9b2" stroke-width="${ROAD_W + 3}"`) + line(`stroke="#fbf3da" stroke-width="${ROAD_W - 3}"`)
    for (let i = g.lo; i <= g.hi; i++) out += nodeSvg(i, i < st ? 'done' : i === st ? 'cur' : 'next')
    // הצללים: קבוצה אחת עם שקיפות, כך שצללים חופפים לא מתכהים זה על זה
    out += `<g fill="#1d2a10" opacity=".26">${segsSt.map(sg => sg.shadow).join('')}</g>`
    for (const sg of segsSt) for (const it of sg.items) out += it.svg
    return { ...g, markup: out }
  }
  // מפתח לתמונה: התחנה, העולמות שבה וגודל החלון (העולם של תחנה עתידית = השיעור הנוכחי, כך שהמפתח שהוכן מראש מתאים)
  const picKey = (st: number) => {
    const g = geom(st, H), wAt = worldFor(st), ids: string[] = []
    for (let i = Math.max(0, g.lo - 1); i <= g.hi + 3; i++) ids.push(wAt(i))
    return `${st}|${ids.join(',')}|${Math.round(size.w)}x${Math.round(size.h)}`
  }

  type Pic = { key: string; st: number; cv: HTMLCanvasElement; y0: number; lh: number }
  const pics = useRef(new Map<string, Promise<Pic>>())
  const ready = useRef(new Map<string, Pic>())
  const shown = useRef<Pic | null>(null)
  const staticRef = useRef<HTMLDivElement>(null)
  const now = useRef({ Y0, scale })
  const place = () => {
    const p = shown.current
    if (!p) return
    p.cv.style.top = ((p.y0 - now.current.Y0) * now.current.scale).toFixed(1) + 'px'
    p.cv.style.height = (p.lh * now.current.scale).toFixed(1) + 'px'
  }
  useLayoutEffect(() => { now.current = { Y0, scale }; place() })
  const show = (p: Pic) => {
    if (shown.current === p) return
    shown.current = p
    place()                                   // קודם המיקום, ואז ההחלפה — באותה משימה, בלי פריים באמצע
    staticRef.current?.replaceChildren(p.cv)
  }
  const picOf = (st: number): Promise<Pic> => {
    const key = picKey(st)
    let pr = pics.current.get(key)
    if (pr) return pr
    const L = layerOf(st)
    // חדות: לפי צפיפות המסך, אבל לא יותר מ-8 מגה־פיקסל לשכבה
    let dpr = Math.min(2, window.devicePixelRatio || 1)
    const cssW = W * scale, cssH = L.LH * scale
    if (cssW * cssH * dpr * dpr > 8e6) dpr = Math.sqrt(8e6 / (cssW * cssH))
    const pw = Math.round(cssW * dpr), ph = Math.round(cssH * dpr)
    const url = URL.createObjectURL(new Blob([`<svg xmlns="${NS}" width="${pw}" height="${ph}" viewBox="0 ${L.Y0} ${W} ${L.LH}" preserveAspectRatio="none">${L.markup}</svg>`], { type: 'image/svg+xml' }))
    const img = new Image()
    img.src = url
    pr = img.decode().then(() => {
      const cv = document.createElement('canvas')
      cv.className = 'm-static'
      cv.width = pw; cv.height = ph
      cv.getContext('2d')?.drawImage(img, 0, 0, pw, ph)
      const p = { key, st, cv, y0: L.Y0, lh: L.LH }
      ready.current.set(key, p)
      return p
    }).finally(() => URL.revokeObjectURL(url))
    pr.catch(() => pics.current.delete(key))
    pics.current.set(key, pr)
    return pr
  }
  // שומרים רק את מה שמוצג ואת הצעד הבא; השאר משתחרר מהזיכרון
  const prune = (keep: string[]) => {
    for (const k of [...pics.current.keys()]) if (!keep.includes(k)) {
      const p = ready.current.get(k)
      if (p && p !== shown.current) { p.cv.width = p.cv.height = 0; ready.current.delete(k) }
      if (p !== shown.current) pics.current.delete(k)
    }
  }

  useEffect(() => {
    if (!LP) return
    let dead = false, timer = 0, idleH = 0
    const key = picKey(steps)
    const ahead = () => {
      // הצעד הבא: מציירים מראש כשהדמות כבר עומדת (אחרי ההליכה והנפנוף), בזמן מת
      timer = window.setTimeout(() => {
        const run = () => { if (!dead) picOf(steps + 1).then(() => prune([key, picKey(steps + 1)])).catch(() => {}) }
        idleH = 'requestIdleCallback' in window ? (window as any).requestIdleCallback(run, { timeout: 3000 }) : setTimeout(run, 0) as unknown as number
      }, 3200)
    }
    const go = () => picOf(steps).then(p => { if (dead) return; show(p); prune([key]); ahead() }).catch(() => {})
    const have = ready.current.get(key)
    if (have) { show(have); ahead() }
    // רק גודל החלון השתנה (זום): התמונה הקיימת נמתחת מיד, והציור החדש אחרי שהזום נרגע
    else if (shown.current?.st === steps) timer = window.setTimeout(go, 350)
    else go()
    return () => {
      dead = true; clearTimeout(timer)
      if (idleH && 'cancelIdleCallback' in window) (window as any).cancelIdleCallback(idleH)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- picOf / picKey נגזרים מאלה
  }, [LP, steps, size.w, size.h, lessonId, worlds])

  const layer = { viewBox: vb, preserveAspectRatio: 'none' as const, 'aria-hidden': true }
  return (
    <div ref={boxRef} className="m-map" aria-label={label}>
      <div ref={worldRef} className="m-layers" style={{ height: LH * scale }}>
        {/* קבועה: אדמה, שביל, תחנות, עצמים — תמונה אחת על canvas (לא אלפי אלמנטים בדף) */}
        <div ref={staticRef} aria-hidden />
        {/* חיה: הטבעת, הדמות, החיות והעצמים שלפניהן */}
        <div ref={liveRef} className="m-live" />
        {/* עליונה: ערפל, אצבע, אזורי לחיצה */}
        <svg {...layer} className="m-top">
          <defs>
            <linearGradient id="m-fog" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFFEFA" stopOpacity="0" />
              <stop offset=".55" stopColor="#FFFEFA" stopOpacity=".85" />
              <stop offset="1" stopColor="#FFFEFA" stopOpacity="1" />
            </linearGradient>
          </defs>
          <rect x={-10} y={fogY} width={W + 20} height={GAP * 2.2} fill="url(#m-fog)" />
          <rect x={-10} y={fogY + GAP * 2.2 - 1} width={W + 20} height={Y1 - fogY} fill="#FFFEFA" />
          {onStart && (
            <g className="m-hit" role="button" tabIndex={0} aria-label={startLabel} onClick={onStart}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onStart() } }}>
              <ellipse cx={px(steps)} cy={py(steps) - 16} rx={40} ry={40} fill="transparent" />
            </g>
          )}
          {onNext && (
            <g className="m-hit" role="button" tabIndex={0} onClick={onNext}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNext() } }}>
              <ellipse cx={px(steps + 1)} cy={py(steps + 1)} rx={36} ry={22} fill="transparent" />
            </g>
          )}
        </svg>
        {/* האצבע: אלמנט קטן משלו מעל השכבות, כדי שהתנועה שלה לא תצייר מחדש את השכבה העליונה */}
        {hand && onStart && (
          <svg className="m-hand m-hand-bob" viewBox="-14 -2 36 72" aria-hidden
            style={{ position: 'absolute', inset: 'auto', left: (px(steps) - 4) * scale, top: (py(steps) + 6 - Y0) * scale, width: 36 * scale, height: 72 * scale, zIndex: 3 }}>
            <g transform="scale(.9) translate(-14 0)">
              <polygon points="10,4 14,0 18,4 18,28 10,28" fill="#FFDDB8" /><polygon points="14,0 18,4 18,28 14,28" fill="#F6C99A" />
              <polygon points="18,16 25,15 26,28 18,28" fill="#F6C99A" /><polygon points="26,18 32,18 33,30 26,30" fill="#EBB585" />
              <polygon points="4,26 34,26 36,46 8,48" fill="#FFDDB8" /><polygon points="20,26 34,26 36,46 22,47" fill="#F6C99A" />
              <polygon points="0,30 6,27 9,38 3,39" fill="#FFDDB8" />
              <polygon points="7,47 36,45 37,60 8,62" fill="#3D6FE0" /><polygon points="22,46 36,45 37,60 23,61" fill="#2D57C2" />
            </g>
          </svg>
        )}
      </div>
    </div>
  )
}
