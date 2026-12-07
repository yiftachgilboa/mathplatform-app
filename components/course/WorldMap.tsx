'use client'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Look } from '@/lib/shop/config'
import { worldOf } from '@/lib/course/path'
import { useArt } from './LowPoly'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

// ---------- הגאומטריה של המפה: שביל מתפתל שיורד למטה (הדמות הולכת אלינו, הפנים שלה תמיד מולנו) ----------
const W = 600          // רוחב המפה ביחידות svg
const GAP = 150        // המרחק בין תחנות
const TOP = 110
/** כמה תחנות קדימה ״בנויות״ (מעבר להן — ערפל) */
export const AHEAD = 4
const BEHIND = 3
const px = (u: number) => W / 2 + 140 * Math.sin(u * .9 + .6)
const py = (u: number) => TOP + u * GAP
const roadX = (y: number) => px((y - TOP) / GAP)
const HERO_H = 46      // גובה הדמות במפה (עץ ≈ פי 2–3 ממנה)
const TILT = .3
const ROAD_W = 22      // שביל עדין
const CLEAR = ROAD_W / 2 + 5
const NS = 'http://www.w3.org/2000/svg'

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

type Box = { x0: number; y0: number; x1: number; y1: number }
type Item = { y: number; svg: string; box: Box }
type Seg = { flat: string; items: Item[] }

/** האם בנקודה יש מקום פנוי (לא שביל, לא יער, לא אובייקט גדול) — בשביל החיות */
function openAt(x: number, y: number, th: number) {
  if (x < 20 || x > W - 20 || Math.abs(x - roadX(y)) < CLEAR + 16) return false
  const j = Math.round((y - TOP) / GAP)
  for (let k = j - 1; k <= j + 2; k++) {
    const f = featureAt(k)
    if (insideFeat(f, x, y, 14)) return false
    // לא מתחת להר (שם הוא היה צריך להצטייר שוב מעל החיה): כל המלבן שלו על המסך
    if (f?.kind === 'mountain' && Math.abs(x - f.x) < f.rx * 1.6 + 40 && y > f.y - 240 && y < f.y + 6) return false
  }
  return forestAt(x, y) < th - .03
}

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
  let flat = ''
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
    const list = LP.facets(it.obj, LP.camera({ a: TILT, ox: it.x, oy: it.y }))
    const bb = LP.bounds(list), box = { x0: bb.x, y0: bb.y, x1: bb.x + bb.w, y1: bb.y + bb.h }
    if (coversRoad(box, it.y, 4)) continue      // שום דבר לא עומד לפני השביל ומסתיר אותו (ואת הדמות שהולכת עליו)
    items.push({ y: it.y, svg: LP.polys(list), box })
  }
  theme(LP, 'day')
  return { flat, items }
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

// ---------- חיות: לכל אחת מסלול מתוכנן בשטח פתוח (לפעמים לאורך קצה היער), קצב משתנה, עצירות ----------
/** גובה על המסך (יחידות svg) לכל סוג; הדמות 46 */
const ANIMAL_H: Record<string, number> = { 'critter:fox': 30, 'critter:bear': 36, 'critter:rabbit': 30, bird: 20, hedgehog: 28, spider: 30, alien: 34 }
/** מהירות בסיס (יחידות לשנייה) */
const ANIMAL_V: Record<string, number> = { 'critter:fox': 22, 'critter:bear': 11, 'critter:rabbit': 26, bird: 16, hedgehog: 8, spider: 10, alien: 13 }
const MAX_ROT = 1.45
function animalObj(LP: any, spec: string, o: any) {
  if (spec.startsWith('critter:')) return LP.make.critter({ kind: spec.slice(8), ...o })
  if (spec === 'hedgehog' || spec === 'alien') return LP.make[spec]({ ...o, rot: o.rot * .7 })
  return LP.make[spec](o)
}
type Route = { spec: string; theme: string; pts: { x: number; y: number }[]; seed: number }
/** המסלולים של החיות בקטעים שליד הדמות: נקודות בשטח פתוח, וכל קו ביניהן עובר רק בשטח פתוח */
function routesNear(steps: number, worldAt: (i: number) => string): Route[] {
  const out: Route[] = []
  for (let i = Math.max(0, steps - 2); i <= steps + 3; i++) {
    const w = worldOf(worldAt(i)), th = FOREST_TH[w.biome] ?? .52
    if (!w.animals.length || hash(i, 5) < .2) continue
    let s = i * 977 + 13
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    // בית: נקודה פתוחה בקטע
    let home: { x: number; y: number } | null = null
    for (let k = 0; k < 30 && !home; k++) { const x = 30 + r() * (W - 60), y = py(i) + (r() - .5) * GAP * .8; if (openAt(x, y, th)) home = { x, y } }
    if (!home) continue
    const pts = [home]
    const lineOpen = (a: { x: number; y: number }, c: { x: number; y: number }) => { const n = Math.ceil(Math.hypot(c.x - a.x, c.y - a.y) / 8); for (let k = 1; k <= n; k++) if (!openAt(a.x + (c.x - a.x) * k / n, a.y + (c.y - a.y) * k / n, th + .04)) return false; return true }
    for (let k = 0; k < 40 && pts.length < 5; k++) {
      const last = pts[pts.length - 1], a = r() * 6.283, len = 30 + r() * 70
      const c = { x: last.x + Math.cos(a) * len, y: last.y + Math.sin(a) * len * .45 }
      if (Math.abs(c.y - home.y) < 60 && openAt(c.x, c.y, th + .04) && lineOpen(last, c)) pts.push(c)
    }
    if (pts.length < 3 || !lineOpen(pts[pts.length - 1], home)) { if (pts.length < 2) continue }
    out.push({ spec: w.animals[Math.floor(hash(i, 9) * w.animals.length)], theme: w.theme, pts, seed: i })
  }
  return out
}

/**
 * דמות מונפשת עם מטמון פריימים: כל צירוף (כיוון, תנוחה, שלב בצעד) נבנה פעם אחת, ואחר כך רק מחליפים נקודות בפוליגונים.
 * בניית הגוף התלת־ממדי בכל פריים הייתה רוב העומס של המפה.
 */
type Frame = { pts: string[]; fill: string[]; face: string }
function sprite(LP: any, el: SVGSVGElement) {
  const g = document.createElementNS(NS, 'g'), fg = document.createElementNS(NS, 'g')
  el.replaceChildren(g, fg)
  const cam = LP.camera({ a: TILT }), pool: SVGPolygonElement[] = [], cache = new Map<string, Frame>()
  let cur: Frame | null = null
  return (key: string, make: () => any) => {
    let f = cache.get(key)
    if (!f) {
      const o = make(), list = LP.facets(o, cam)
      f = { pts: list.map((p: any) => p.pts.map((q: number[]) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')), fill: list.map((p: any) => p.fill), face: o.face ? LP.face(o, cam) : '' }
      if (cache.size > 400) cache.clear()
      cache.set(key, f)
    }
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
/** כמה פריימים בצעד, ואורך הצעד (בשניות של t) לכל סוג */
const STEP_FRAMES = 10
const stepLen = (spec: string) => spec.startsWith('critter:') ? 1 / 1.3 : spec === 'hedgehog' ? 1 / 1.5 : 1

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
function makeHerd(LP: any, root: HTMLElement, routes: Route[], s: number, put: Put) {
  type A = Route & { x: number; y: number; leg: number; dir: 1 | -1; v: number; vGoal: number; vAt: number; rest: number; rot: number; phase: number; el: SVGSVGElement; paint: ReturnType<typeof sprite>; w: number; h: number; base: number }
  const herd: A[] = routes.map(rt => {
    theme(LP, rt.theme)
    const cam = LP.camera({ a: TILT })
    const bs = [-MAX_ROT, -.7, 0, .7, MAX_ROT].map(rot => LP.bounds(LP.facets(animalObj(LP, rt.spec, { size: 100, rot, seed: rt.seed }), cam)))
    theme(LP, 'day')
    const x0 = Math.min(...bs.map(b => b.x)), x1 = Math.max(...bs.map(b => b.x + b.w)), y0 = Math.min(...bs.map(b => b.y)), y1 = Math.max(...bs.map(b => b.y + b.h))
    const half = Math.max(-x0, x1), vh = y1 - y0 + 6
    const h = ANIMAL_H[rt.spec] ?? 30, wpx = h * half * 2 / vh
    const el = spriteEl(root, wpx, h, s, true)
    el.setAttribute('viewBox', `${-half} ${y0 - 3} ${half * 2} ${vh}`)
    const start = Math.floor(hash(rt.seed, 17) * rt.pts.length)
    return { ...rt, x: rt.pts[start].x, y: rt.pts[start].y, leg: start, dir: 1, v: 0, vGoal: 0, vAt: 0, rest: 0, rot: hash(rt.seed, 3) < .5 ? 1 : -1, phase: 0, el, paint: sprite(LP, el), w: wpx, h: h * (vh - 3) / vh, base: ANIMAL_V[rt.spec] ?? 14 }
  })
  /** האזור שכל חיה מסתובבת בו (בשביל העצמים שמצוירים מעליה) */
  const areas = herd.map(a => {
    const xs = a.pts.map(p => p.x), ys = a.pts.map(p => p.y)
    return { x0: Math.min(...xs) - a.w / 2 - 4, x1: Math.max(...xs) + a.w / 2 + 4, y0: Math.min(...ys) - a.h - 4, y1: Math.max(...ys) + 2, foot: Math.min(...ys) }
  })
  const actors: Actor[] = herd.map(a => ({ key: a.y, el: a.el }))
  return {
    areas, actors,
    step(now: number, dt: number, view: [number, number]) {
      herd.forEach((a, k) => {
        // תנועה: מאיצים ומאטים, הקצב משתנה מדי פעם, ובנקודות לפעמים עוצרים להסתכל מסביב
        if (now > a.rest) {
          const n = a.pts.length
          let next = (a.leg + a.dir + n) % n
          const tgt = a.pts[next], dx = tgt.x - a.x, dy = tgt.y - a.y, dist = Math.hypot(dx, dy)
          if (now > a.vAt) { a.vGoal = a.base * (.45 + Math.random() * .9); a.vAt = now + 900 + Math.random() * 1800 }
          const brake = Math.sqrt(2 * a.base * 1.2 * dist)
          const goal = Math.min(a.vGoal, brake)
          a.v += Math.sign(goal - a.v) * Math.min(Math.abs(goal - a.v), a.base * 1.6 * dt)
          if (dist < 1.5) {
            a.leg = next
            if (Math.random() < .55) { a.rest = now + 700 + Math.random() * 3200; a.v = 0 }
            if (Math.random() < .2) a.dir = (a.dir === 1 ? -1 : 1)   // לפעמים חוזרים באותה דרך
            next = (a.leg + a.dir + n) % n
          } else {
            const m = Math.min(dist, Math.max(a.v, 2) * dt)
            a.x += dx / dist * m; a.y += dy / dist * m
            // הכיוון: לצד שאליו הולכים, ופנים קצת אלינו כשיורדים
            const want = Math.sign(dx || a.rot) * Math.min(MAX_ROT, Math.max(.35, Math.atan2(Math.abs(dx), dy)))
            a.rot += (want - a.rot) * Math.min(1, dt * 6)
          }
        } else {
          a.v = 0
          // בזמן מנוחה: מסתכלים לרגע אלינו וחוזרים
          const look = Math.sin(now / 900 + a.seed) > .6 ? .3 * Math.sign(a.rot) : Math.sign(a.rot) * MAX_ROT
          a.rot += (look - a.rot) * Math.min(1, dt * 3)
        }
        a.phase += a.v * dt * .09
        actors[k].key = a.y
        if (a.y < view[0] || a.y - a.h > view[1]) return      // מחוץ למסך: רק זז
        put(a.el, a.x - a.w / 2, a.y - a.h)
        const walk = a.v > 1.5, L = stepLen(a.spec)
        const rq = Math.round(a.rot / .15) * .15
        const fk = walk ? Math.floor((a.phase / L % 1) * STEP_FRAMES) : -1
        a.paint(rq.toFixed(2) + '|' + fk, () => {
          theme(LP, a.theme)
          const o = animalObj(LP, a.spec, { size: 100, seed: a.seed, rot: rq, pose: walk ? 'walk' : 'stand', t: walk ? fk / STEP_FRAMES * L : 0 })
          theme(LP, 'day')
          return o
        })
      })
    },
  }
}

const overlap = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0

/** תחנה: משטח בצורת אליפסה (נראה כמו אבן שטוחה), עם המספר */
const Node = memo(function Node({ i, state }: { i: number; state: 'done' | 'cur' | 'next' }) {
  const x = px(i), y = py(i)
  const fill = state === 'done' ? '#6cc3a0' : state === 'cur' ? '#9ad8f2' : '#fbf7ea'
  const rim = state === 'done' ? '#3f9a78' : state === 'cur' ? '#5aaed6' : '#ddd3b6'
  return (
    <g className="m-pop" style={{ transformOrigin: `${x}px ${y}px` }}>
      <ellipse cx={x} cy={y + 6} rx={27} ry={12} fill="#000" opacity=".1" />
      <ellipse cx={x} cy={y + 3.5} rx={25} ry={11} fill={rim} />
      <ellipse cx={x} cy={y} rx={25} ry={11} fill={fill} />
      {state !== 'cur' && <text x={x} y={y + 5} textAnchor="middle" fontSize={14} fontWeight={500} fill={state === 'done' ? '#fff' : '#9a9178'}>{i + 1}</text>}
    </g>
  )
})

/**
 * המפה של הילד: שביל שנבנה קדימה. כל תחנה שייכת לעולם (שיעור) שהיה כשהדמות הגיעה אליה; התחנות שלפניה — לעולם הנוכחי.
 * steps גדל ← הדמות הולכת לתחנה הבאה והמצלמה יורדת איתה; תחנה חדשה צצה מהערפל למטה.
 *
 * ביצועים: שלוש שכבות svg נפרדות (כל אחת שכבת קומפוזיציה משלה) — קבועה (אדמה, שביל, עצמים), חיה (הדמות, החיות,
 * והעצמים שעומדים לפניהן, מצוירים שוב), ועליונה (ערפל, יד, אזורי לחיצה). המצלמה זזה ב-transform של CSS, כך שהשכבה
 * הקבועה (אלפי פוליגונים) לא מצוירת מחדש אף פעם בזמן תנועה.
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

  const worldAt = (i: number) => (i < worlds.length && i <= steps ? worlds[i] : lessonId)
  const lo = Math.max(0, steps - BEHIND), hi = steps + AHEAD
  const range = Array.from({ length: hi - lo + 1 }, (_, k) => lo + k)
  const fogY = py(hi) + GAP * .15
  // גבולות השכבות (ביחידות svg): מעט מעל מה שהמצלמה יכולה לראות, ועד הערפל המלא
  const Y0 = py(lo) - 320, Y1 = fogY + GAP * 2.2 + 500
  const LH = Y1 - Y0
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
    if (!LP) return { flat: '', items: [] }
    const k = i + ':' + id
    let s = cache.current.get(k)
    if (s == null) { s = segmentOf(LP, i, id); cache.current.set(k, s) }
    return s
  }
  const segs = useMemo(() => range.map(i => ({ i, id: worldAt(i), ...segOf(i, worldAt(i)) })),
  // eslint-disable-next-line react-hooks/exhaustive-deps -- segOf / worldAt נגזרים מאלה
  [LP, lo, hi, steps, lessonId, worlds])

  // רצועת אדמה לכל תחנה; במעבר בין עולמות — מעבר צבע רך
  const bands = useMemo(() => {
    const out: { y: number; h: number; fill: string; i: number; id: string }[] = []
    for (let i = Math.max(0, lo - 3); i <= hi + 3; i++) {
      const id = worldAt(i)
      out.push({ i, id, y: i === 0 ? -2000 : py(i - .5), h: i === 0 ? 2000 + py(.5) : GAP + 1, fill: colorOf(id).base })
    }
    return out
  // eslint-disable-next-line react-hooks/exhaustive-deps -- worldAt / colorOf נגזרים מאלה
  }, [LP, lo, hi, steps, lessonId, worlds])

  // השביל: קו חלק לפי אותה פונקציה שהדמות הולכת עליה
  const road = useMemo(() => {
    const pts: string[] = []
    for (let u = Math.max(-3, lo - 3); u <= hi + .7; u += .05) pts.push(px(u).toFixed(1) + ',' + py(u).toFixed(1))
    return pts.join(' ')
  }, [lo, hi])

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
    ringEl.innerHTML = '<ellipse class="m-ring" cx="0" cy="0" rx="32" ry="14" fill="none" stroke="#fff" stroke-width="3"/>'
    put(ringEl, px(steps) - 36, py(steps) - 17)

    const b = LP.bounds(LP.facets(LP.hero({}, { size: 100, pose: 'stand', t: 0 }), LP.camera({ a: TILT })))
    const hvb = [b.x - 14, b.y - 16, b.w + 28, b.h + 20]
    const hw = HERO_H * hvb[2] / hvb[3]
    const hero = spriteEl(live, hw, HERO_H, sc, true)
    hero.setAttribute('viewBox', hvb.map(n => n.toFixed(1)).join(' '))
    const paint = sprite(LP, hero)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const herd = makeHerd(LP, live, still ? [] : routesNear(steps, i => (i < worlds.length && i <= steps ? worlds[i] : lessonId)), sc, put)

    const t0 = performance.now()
    let raf = 0, last = 0, from = pos.current, walkStart = 0, wave = 0
    const target = steps
    if (still && from < target) setTimeout(() => arriveRef.current?.(), 0)
    if (from > target || still) from = target          // איפוס / בלי תנועה: קפיצה
    if (from < target) walkStart = t0 + 350
    const dur = Math.min(4, target - from) * 1300

    // העצמים שעומדים באזור של הדמות או של חיה: עותק שלהם בשכבה החיה, ממוין לפי עומק
    const heroArea: (Box & { foot: number })[] = []
    for (let u = Math.min(from, target) - .1; u <= target + .1; u += .08) heroArea.push({ x0: px(u) - hw / 2, x1: px(u) + hw / 2, y0: py(u) - HERO_H + 6, y1: py(u) + 6, foot: py(u) })
    const areas = [...heroArea, ...herd.areas]
    const actors: Actor[] = [{ key: py(from), el: hero }, ...herd.actors]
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
      put(hero, x - hw / 2, y - HERO_H + 6)
      actors[0].key = y + 4
      // המצלמה: הדמות בשליש העליון (השביל שלפניה — למטה)
      const goal = y - H * .34
      cam.current = cam.current == null || still ? goal : Math.abs(goal - cam.current) < .05 ? goal : cam.current + (goal - cam.current) * .12
      applyCam()
      if (now - last > 45) {
        const dt = Math.min(.2, (now - last) / 1000)
        last = now
        // הליכה ועמידה מהמטמון (שלב בצעד / בנשימה); נפנוף וחגיגה — חיים, הם קצרים
        const lk = JSON.stringify(lookRef.current)
        const live = pose !== 'walk' && pose !== 'stand'
        const fk = pose === 'walk' ? Math.floor(((t / (1 / 1.5)) % 1) * STEP_FRAMES) : pose === 'stand' ? Math.floor(((t * 2.2 / 6.283) % 1) * 6) : t.toFixed(2)
        paint(live ? 'x' + now : lk + pose + fk + expression, () => LP.hero(lookRef.current, { size: 100, pose, t: pose === 'walk' ? +fk / STEP_FRAMES / 1.5 : pose === 'stand' ? +fk / 6 * 6.283 / 2.2 : t, rot: 0, expression }))
        herd.step(now, dt, [cam.current ?? 0, (cam.current ?? 0) + H])
        sort()
      }
      raf = requestAnimationFrame(frame)
    }
    sort()
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); live.replaceChildren() }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- worlds / lessonId / segs: נבנים מחדש עם הצעד
  }, [LP, steps, H, paused, segs, scale])

  const layer = { viewBox: vb, preserveAspectRatio: 'none' as const, 'aria-hidden': true }
  return (
    <div ref={boxRef} className="m-map" aria-label={label}>
      <div ref={worldRef} className="m-layers" style={{ height: LH * scale }}>
        {/* קבועה: אדמה, שביל, תחנות, עצמים */}
        <svg {...layer}>
          <defs>
            {bands.map((b, k) => k > 0 && bands[k - 1].id !== b.id && (
              <linearGradient key={'g' + b.i} id={'m-join' + b.i} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={bands[k - 1].fill} />
                <stop offset="1" stopColor={b.fill} />
              </linearGradient>
            ))}
          </defs>
          {bands.map(b => <rect key={'b' + b.i + b.id} x={-10} y={b.y} width={W + 20} height={b.h} fill={b.fill} />)}
          {bands.map((b, k) => k > 0 && bands[k - 1].id !== b.id && <rect key={'j' + b.i} x={-10} y={b.y - GAP * .6} width={W + 20} height={GAP * 1.2} fill={`url(#m-join${b.i})`} />)}
          {LP && bands.map(b => <g key={'p' + b.i + b.id} dangerouslySetInnerHTML={{ __html: patches(b.i, colorOf(b.id)) }} />)}
          {segs.map(s => s.flat && <g key={'w' + s.i + s.id} dangerouslySetInnerHTML={{ __html: s.flat }} />)}

          <polyline points={road} fill="none" stroke="#000" strokeOpacity=".07" strokeWidth={ROAD_W + 4} strokeLinecap="round" strokeLinejoin="round" transform="translate(0 3)" />
          <polyline points={road} fill="none" stroke="#e6d9b2" strokeWidth={ROAD_W + 3} strokeLinecap="round" strokeLinejoin="round" />
          <polyline points={road} fill="none" stroke="#fbf3da" strokeWidth={ROAD_W - 3} strokeLinecap="round" strokeLinejoin="round" />

          {range.map(i => <Node key={i} i={i} state={i < steps ? 'done' : i === steps ? 'cur' : 'next'} />)}
          {segs.map(s => <g key={'s' + s.i + s.id} className={s.i === hi ? 'm-pop' : undefined} style={{ transformOrigin: `${W / 2}px ${py(s.i)}px` }} dangerouslySetInnerHTML={{ __html: s.items.map(it => it.svg).join('') }} />)}
        </svg>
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
          {hand && onStart && (
            <g className="m-hand" transform={`translate(${px(steps) + 10} ${py(steps) + 8})`}>
              <g className="m-hand-bob">
                <g transform="scale(.9) translate(-14 0)">
                  <polygon points="10,4 14,0 18,4 18,28 10,28" fill="#FFDDB8" /><polygon points="14,0 18,4 18,28 14,28" fill="#F6C99A" />
                  <polygon points="18,16 25,15 26,28 18,28" fill="#F6C99A" /><polygon points="26,18 32,18 33,30 26,30" fill="#EBB585" />
                  <polygon points="4,26 34,26 36,46 8,48" fill="#FFDDB8" /><polygon points="20,26 34,26 36,46 22,47" fill="#F6C99A" />
                  <polygon points="0,30 6,27 9,38 3,39" fill="#FFDDB8" />
                  <polygon points="7,47 36,45 37,60 8,62" fill="#3D6FE0" /><polygon points="22,46 36,45 37,60 23,61" fill="#2D57C2" />
                </g>
              </g>
            </g>
          )}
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
      </div>
    </div>
  )
}
