'use client'
import { tone } from '@/lib/shop/client'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import type { Look } from '@/lib/shop/config'
import { worldOf } from '@/lib/course/path'
import { useArt } from './LowPoly'
import type { Building } from '@/lib/course/buildings'
import { buildingSpec, doorOf, placeBuilding, TILT, type BSpec, type Mover } from './mapBuildings'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

// ---------- הגאומטריה של המפה: שביל מתפתל שיורד למטה (הדמות הולכת אלינו, הפנים שלה תמיד מולנו) ----------
const W = 600          // רוחב המפה ביחידות svg
const SIDE = 170       // נוף נוסף מכל צד (לא בטלפון): כדי שהמצלמה תוכל למרכז גם תחנה שבקצה המפה
const GAP = 150        // המרחק בין תחנות
const TOP = 110
/** כמה תחנות קדימה ״בנויות״ (מעבר להן — ערפל) */
export const AHEAD = 2   // השחקן לא עובר מהר בין תחנות: שתיים קדימה מספיקות, והשאר ערפל
const px = (u: number) => W / 2 + 140 * Math.sin(u * .9 + .6)
const py = (u: number) => TOP + u * GAP
const roadX = (y: number) => px((y - TOP) / GAP)
const PHONE_SPAN = 2.3  // בטלפון: כמה מרווחי תחנות נכנסים לגובה החלון (לפחות)
const PHONE_W = 276     // בטלפון: רוחב החלון ביחידות המפה — תחנה וכל מבנה זה לצד זה (חוץ מהמקדש)
const HERO_H = 46      // גובה הדמות במפה (עץ ≈ פי 2–3 ממנה); בטלפון פי 2 (heroH)
const WALK_MS = 3900   // הליכה לתחנה — לאט, שהילד ייהנה ממנה
const LEG_HZ = 1.1     // מחזורי צעדים בשנייה (שני צעדים בכל מחזור)
const ROAD_W = 22      // שביל עדין
const CLEAR = ROAD_W / 2 + 5
const NS = 'http://www.w3.org/2000/svg'

/** דריכה על שביל עפר: חבטה נמוכה ורכה + רחש קצר (בכל צעד מעט אחרת) */
function footstep(n: number) {
  const k = n % 2 ? 1 : .88
  tone(95 * k + Math.random() * 12, .09, 'sine', .07)
  tone(420 * k + Math.random() * 60, .035, 'triangle', .012, .005)
}

/**
 * מה בונים סביב תחנה st (ביחידות svg): מלמעלה — מה שהמצלמה רואה כשהדמות עוד בתחנה הקודמת (תחילת ההליכה),
 * ולמטה — עד שהערפל מלא. H = גובה החלון.
 */
const LOW = -3   // הנוף ממשיך גם מעל התחנה הראשונה (היא במרכז החלון)
function geom(st: number, H: number) {
  const hi = st + AHEAD, fogY = py(hi) + GAP * .15
  const Y0 = py(st) - GAP - H / 2 - 130, Y1 = fogY + GAP * 2.2
  const lo = Math.max(LOW, Math.floor((Y0 - TOP) / GAP - .5))   // גם קטע שרק העצים שלו נכנסים מלמטה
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

// ---------- אזור המבנה של תחנה: בלי עצים (המבנים עצמם נבנים בשכבה משלהם, ראו mapBuildings.ts) ----------
// מ-19.12.2026 אין אגמים וציוני דרך בדרך: מבנים רק לצד פעילויות.
type Feat = { x: number; y: number; rx: number; ry: number; side: number }
const buildSide = (j: number) => (px(j) < W / 2 ? 1 : -1)
function featureAt(j: number): Feat | null {
  if (j < 0) return null
  const side = buildSide(j)
  return { x: px(j) + side * 96, y: py(j) - 24, rx: 92, ry: 74, side }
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
type Item = { y: number; svg: string; box: Box; shadow: string }
type Seg = { flat: string; items: Item[] }

// ---------- קנה מידה: גובה יעד ביחידות המפה לכל סוג עצם (הדמות ≈ 39) ----------
// עץ ≈ פי 2 מהדמות; מבנה הוא ציון דרך קטן — קצת יותר מעץ, אף פעם לא גוש שממלא את המסך.
const TREE = 78
const TALL_H: Record<string, number> = { tree: TREE, pine: TREE * 1.05, cactus: TREE * .68, palm: TREE * 1.15 }
const unit = new Map<string, { h: number; w: number }>()
/** הגובה והרוחב של עצם בגודל 100 (נמדד פעם אחת לכל סוג) */
function unitOf(LP: any, key: string, mk: () => any) {
  let u = unit.get(key)
  if (!u) { const b = LP.bounds(LP.facets(mk(), LP.camera({ a: TILT }))); u = { h: b.h || 100, w: b.w || 100 }; unit.set(key, u) }
  return u
}


/**
 * הקישוטים של קטע אחד (מחצי תחנה לפני ועד חצי אחרי). פיזור על רשת עם רעש, לפי שדות רציפים:
 * חורשות בצדדים, רצועה פתוחה לאורך השביל, מסלעות ופרחים בקבוצות קטנות — ובחלק מהקטעים אגם או מבנה קטן.
 * כל פריט נפרד (עם ה-y וה-box שלו): הסדר לפי עומק, ומה שעומד לפני הדמות/חיה מצויר שוב מעליה.
 */
const SP = 34
function segmentOf(LP: any, i: number, lessonId: string, side: number): Seg {
  const w = worldOf(lessonId), rand = LP.rng(i * 31 + 7)
  theme(LP, w.theme)
  // גזעים כרותים שייכים ליער ולגבעות, לא למדבר
  const fits = (d: any) => d.mk !== 'log' || w.biome === 'forest' || w.biome === 'hills'
  const b = LP.biome(w.biome), tall = b.decor.filter((d: any) => d.tall && fits(d)), small = b.decor.filter((d: any) => !d.tall && fits(d))
  // גודל לעץ/קקטוס לפי גובה היעד שלו (k = גיוון), ולשאר לפי הטבלה של הביומה
  const tallSize = (t: any, k: number) => {
    const target = TALL_H[t.mk]
    if (!target) return t.size * 54 * k
    return 100 * target * k / unitOf(LP, t.id, () => t.make({ size: 100, seed: 3 })).h
  }
  const th = FOREST_TH[w.biome] ?? .52
  const stony = w.biome === 'desert' || w.biome === 'rocky' ? LP.mat.sandstone : undefined
  const pick = (list: any[]) => list[Math.floor(rand() * list.length)]
  const raw: { x: number; y: number; obj: any }[] = []
  const flat = ''
  const y0 = py(i - .5), y1 = py(i + .5)
  const feats = [featureAt(i - 1), featureAt(i), featureAt(i + 1)]
  const blocked = (x: number, y: number, pad: number) => feats.some(f => insideFeat(f, x, y, pad))
  const seed = () => Math.floor(rand() * 1e5)
  // מין עצים לפי שדה רציף (חורשה של אורנים, חורשה של עצים עגולים), עם מעט ערבוב בגבול
  const tallAt = (x: number, y: number) => tall.length < 2 ? pick(tall)
    : tall[Math.max(0, Math.min(tall.length - 1, Math.floor((noise(x / 190, y / 190, 7) + (rand() - .5) * .16) * tall.length)))]
  // ערימת סלעים — אחד גדול ו־2–4 קטנים צמודים אליו, לא סלע בודד מפוזר
  const pile = (cx: number, cy: number, big: number, mat?: any) => {
    const m = mat ? { mat } : {}
    raw.push({ x: cx, y: cy, obj: LP.make.rock({ size: big, h: .6 + rand() * .45, seed: seed(), ...m }) })
    for (let k = 0, n = 2 + Math.floor(rand() * 3); k < n; k++) {
      const a = rand() * 6.283, d = big * (.55 + rand() * .45)
      const x = cx + Math.cos(a) * d, y = cy + Math.abs(Math.sin(a)) * d * .45 + 2
      if (Math.abs(x - roadX(y)) > CLEAR + 6) raw.push({ x, y, obj: LP.make.rock({ size: big * (.25 + rand() * .3), h: .5 + rand() * .5, seed: seed(), ...m }) })
    }
  }
  // אשכול של 3–7 מאותו סוג — אחד גדול והשאר קטנים, צפופים
  const bunch = (cx: number, cy: number, s: any) => {
    for (let k = 0, n = 3 + Math.floor(rand() * 5); k < n; k++) {
      const a = rand() * 6.283, d = k ? 5 + rand() * 13 : 0
      raw.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d * .55, obj: s.make({ size: s.size * 62 * (k ? .55 + rand() * .2 : 1.05), seed: seed() }) })
    }
  }
  const under = small.filter((d: any) => d.mk !== 'rock' && d.mk !== 'flower')   // שיחים וגדמים בשולי היער
  // באשכולות רק מה שגדל בקבוצות (פרחים, שיחים, פטריות); גדם או בול עץ — אחד, בשולי היער
  const openSmall = small.filter((d: any) => d.mk === 'flower' || d.mk === 'bush' || d.mk === 'toadstool')
  // בעולמות של סלעים (מדבר, סלעים, חלל) יותר ערימות — הסלעים הם הנוף שלהם
  const desert = w.biome === 'desert'
  const rockTh = w.biome === 'desert' || w.biome === 'rocky' || w.biome === 'crystal' ? .64 : .7

  // פיזור: כל נקודת רשת שייכת לקטע שה-y שלה נופל בו
  for (let gy = Math.floor((y0 - SP) / SP); gy <= Math.ceil((y1 + SP) / SP); gy++) for (let gx = -1 - Math.ceil(side / SP); gx <= Math.ceil((W + side) / SP) + 1; gx++) {
    const x = gx * SP + (hash(gx, gy * 3 + 1) - .5) * SP * .95, y = gy * SP + (hash(gx * 5 + 2, gy) - .5) * SP * .95
    if (y < y0 || y >= y1 || x < -24 - side || x > W + 24 + side) continue
    const d = Math.abs(x - roadX(y)), r = hash(gx * 7, gy * 11 + 3)
    // קרחת סביב כל תחנה: היער מתרחק, והתחנה עומדת בשטח פתוח
    const j = Math.round((y - TOP) / GAP), sd = Math.hypot(x - px(j), (y - py(j)) * 1.5)
    const fo = forestAt(x, y) - Math.max(0, 1 - sd / 120) * .35 - Math.max(0, 1 - d / 120) * .16   // ורצועה פתוחה לאורך השביל
    if (fo > th) {
      // יער: בפנים צפוף וגבוה, בקצה דליל ונמוך
      const inner = fo > th + .07
      // קקטוסים לא גדלים צפוף כמו עצים
      const dens = desert ? [.15, .06] : [.46, .2]
      if (r > (inner ? dens[0] : dens[1]) || !tall.length || d < CLEAR + 26 || blocked(x, y, 10)) {
        if (!inner && under.length && d > CLEAR + 6 && r < .35 && !blocked(x, y, 4)) { const s = pick(under); raw.push({ x, y, obj: s.make({ size: s.size * 62, seed: seed() }) }) }
        continue
      }
      const t = tallAt(x, y), k = inner ? .82 + Math.min(.12, fo - th) + rand() * .12 : .7 + rand() * .12
      raw.push({ x, y, obj: t.make({ size: tallSize(t, k), seed: seed() }) })
      continue
    }
    const ro = rockAt(x, y)
    if (ro > rockTh && d > CLEAR + 16 && !blocked(x, y, 12)) {
      // מסלעה: ערימות, גדולות יותר במרכז השדה
      if (r < .16) pile(x, y, 18 + (ro - rockTh) * 260 * (.6 + rand() * .5), stony)
      continue
    }
    // פתוח: עץ בודד או זוג (אותו מין, השני קטן יותר), ופרחים/שיחים רק באשכולות
    if (d < CLEAR + 4 || blocked(x, y, 4)) continue
    if (r > (desert ? .975 : .955) && tall.length && d > CLEAR + 14) {
      const t = tallAt(x, y)
      raw.push({ x, y, obj: t.make({ size: tallSize(t, .75 + rand() * .2), seed: seed() }) })
      if (!desert && rand() < .45) { const xx = x + (rand() < .5 ? -1 : 1) * (18 + rand() * 10), yy = y + 6 + rand() * 8; if (Math.abs(xx - roadX(yy)) > CLEAR + 14) raw.push({ x: xx, y: yy, obj: t.make({ size: tallSize(t, .58 + rand() * .12), seed: seed() }) }) }
      continue
    }
    if (openSmall.length && d > CLEAR + 10 && noise(x / 70, y / 70, 3) > .68 && r < .22) bunch(x, y, pick(openSmall))
  }

  const items: Item[] = []
  for (const it of raw.sort((a, c) => a.y - c.y)) {
    const cam = LP.camera({ a: TILT, ox: it.x, oy: it.y })
    const list = LP.facets(it.obj, cam)
    const bb = LP.bounds(list), box = { x0: bb.x, y0: bb.y, x1: bb.x + bb.w, y1: bb.y + bb.h }
    if (coversRoad(box, it.y, 4)) continue      // שום דבר לא עומד לפני השביל ומסתיר אותו (ואת הדמות שהולכת עליו)
    items.push({ y: it.y, svg: LP.polys(list), box, shadow: LP.castShadow(it.obj, shadowCam(cam)) })   // צל מוטל על הקרקע, לכיוון האור
  }
  theme(LP, 'day')
  return { flat, items }
}

/** אדמה: כתמים רחבים ורכים בגוון קרוב (עקומות, בלי פינות) — עומק עדין, לא צורות שמתחרות בשביל */
function patches(i: number, c: Colors): string {
  let out = ''
  for (let k = 0; k < 2; k++) {
    const r = (n: number) => hash(i * 2 + k, 400 + n)
    const cx = r(0) * (W + SIDE * 2) - SIDE, cy = py(i) + (r(1) - .5) * GAP, rx = 110 + r(2) * 110, ry = 34 + r(3) * 26, n = 7
    const p = Array.from({ length: n }, (_, j) => { const t = j / n * 6.283, q = .78 + r(10 + j) * .4; return [cx + Math.cos(t) * rx * q, cy + Math.sin(t) * ry * q] })
    const mid = (a: number[], b: number[]) => `${((a[0] + b[0]) / 2).toFixed(0)} ${((a[1] + b[1]) / 2).toFixed(0)}`
    const d = p.map((a, j) => `Q${a[0].toFixed(0)} ${a[1].toFixed(0)} ${mid(a, p[(j + 1) % n])}`).join('')
    out += `<path d="M${mid(p[n - 1], p[0])}${d}Z" fill="${k ? c.light : c.dark}" opacity="${k ? .3 : .12}"/>`
  }
  return out
}

/**
 * דמות מונפשת עם מטמון פריימים: כל צירוף (כיוון, תנוחה, שלב בצעד) נבנה פעם אחת, והציור עצמו על canvas (LP.surface, כמו במשחקים).
 * כשהדמות הייתה ~300 מצולעי SVG, ההליכה בטלפון חלש ירדה ל-3–10 פריימים בשנייה.
 */
type Frame = { list: { pts: number[][]; fill: string; over?: boolean }[]; face: string }
// המטמון משותף לכל הצעדים: בלעדיו כל צעד בנה מחדש את כל פריימי ההליכה (קפיצה בקצב בתחילת כל הליכה)
const FRAMES = new Map<string, Frame>()
function frameOf(LP: any, key: string, make: () => any): Frame {
  let f = FRAMES.get(key)
  if (!f) {
    const cam = LP.camera({ a: TILT }), o = make()
    f = { list: LP.facets(o, cam).map((p: any) => ({ pts: p.pts, fill: p.fill, over: p.over })), face: o.face ? LP.face(o, cam) : '' }
    if (key[0] === 'x') return f            // פריים חי (נפנוף, חגיגה) — לא נשמר
    if (FRAMES.size > 200) FRAMES.clear()
    FRAMES.set(key, f)
  }
  return f
}
function sprite(LP: any, el: HTMLElement, vb: number[]) {
  const sf = LP.surface(el, vb)
  let cur: Frame | null = null
  return {
    paint: (key: string, make: () => any) => {
      const f = frameOf(LP, key, make)
      if (f === cur) return
      cur = f
      sf.draw(f.list, f.face, performance.now())
    },
    stop: sf.stop as () => void,
  }
}
/** כמה פריימים בצעד של הדמות */
const STEP_FRAMES = 10
/** כיוון הדמות בהליכה (לאורך השביל), מעוגל כדי שהפריימים יישמרו במטמון */
const walkRot = (u: number) => {
  const a = Math.atan2(px(u + .02) - px(u), GAP * .02)
  return Math.round(Math.max(-1, Math.min(1, a * 1.6 + Math.sign(a) * .35)) / .25) * .25
}

/** הזווית של הדמות אל נקודה (dx,dy על המסך; הקרקע מוטה, אז העומק מתארך). עד 1.2: מעבר לזה הפנים נעלמות מהמצלמה */
const faceTo = (dx: number, dy: number) => Math.max(-1.2, Math.min(1.2, Math.atan2(dx, dy / Math.sin(TILT))))

/** הסדר בשכבה החיה: עצם עם y (רגליים) ואלמנט */
type Actor = { key: number; el: HTMLElement }

/** אלמנט קטן משלו בשכבה החיה: תזוזה = transform (בלי ציור מחדש), עומק = z-index */
type Live = HTMLElement | SVGSVGElement
type Put = (el: Live, x: number, y: number) => void
function spriteEl<T extends Live>(root: HTMLElement, el: T, w: number, h: number, s: number, moving: boolean): T {
  el.style.cssText = `position:absolute;left:0;top:0;width:${(w * s).toFixed(1)}px;height:${(h * s).toFixed(1)}px;overflow:visible${moving ? ';will-change:transform' : ''}`
  root.appendChild(el)
  return el
}
const svgEl = () => document.createElementNS(NS, 'svg')
/** עצם שעומד לפני הדמות: תמונה שמצוירת פעם אחת */
function itemPic(LP: any, svg: string, b: Box, s: number) {
  const cv = document.createElement('canvas'), k = s * Math.min(2, window.devicePixelRatio || 1)
  cv.width = Math.ceil((b.x1 - b.x0) * k); cv.height = Math.ceil((b.y1 - b.y0) * k)
  const c = cv.getContext('2d')!
  c.setTransform(k, 0, 0, k, -b.x0 * k, -b.y0 * k)
  LP.paintSvg(c, svg)
  return cv
}

const overlap = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0

/** תחנה: משושה שטוח וברור (תכלת = הנוכחית, ירוק = הושלמה, קרם = הבאה), עם המספר */
function hexSvg(i: number, state: 'done' | 'cur' | 'next'): string {
  const x = px(i), y = py(i)
  const fill = state === 'done' ? '#6cc3a0' : state === 'cur' ? '#9ad8f2' : '#d9d0b4'
  const rim = state === 'done' ? '#3f9a78' : state === 'cur' ? '#5aaed6' : '#aba286'
  const hex = (cy: number, rx: number, ry: number) => [0, 1, 2, 3, 4, 5].map(k => (x + Math.cos(k * Math.PI / 3) * rx).toFixed(1) + ',' + (cy + Math.sin(k * Math.PI / 3) * ry).toFixed(1)).join(' ')
  return `<polygon points="${hex(y + 8, 36, 15.5)}" fill="#000" opacity=".1"/><polygon points="${hex(y + 4.5, 34, 14.5)}" fill="${rim}"/><polygon points="${hex(y, 34, 14.5)}" fill="${fill}"/>`
    + `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="18" font-weight="500" font-family="Rubik, Arial, sans-serif" fill="#fff" stroke="${rim}" stroke-width="3" stroke-linejoin="round" paint-order="stroke">${i + 1}</text>`
}

// ---------- המבנים: אלמנטים משלהם בשכבה מתחת לדמות (לא בתמונה הקבועה): אפשר להחליף, לפוצץ ולהזיז אותם ---------
type BItem = {
  i: number; key: string; kind: Building; sc: number; spec: BSpec; ox: number; oy: number; side: number
  el: HTMLDivElement; inner: HTMLDivElement
  movers: { el: HTMLElement; m: Mover; base: [number, number] }[]
  openDoor: () => void; closeDoor: () => void
}

function mountBuilding(LP: any, host: HTMLElement, i: number, kind: Building, key: string, sc: number): BItem {
  const spec = buildingSpec(LP, kind)
  const { x: ox, y: oy, side } = placeBuilding(spec, px(i), py(i), W)
  const el = document.createElement('div')
  el.style.cssText = `position:absolute;width:0;height:0;z-index:${i + 1}`
  const inner = document.createElement('div')
  inner.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0'
  el.appendChild(inner)
  host.appendChild(el)
  const put = (svg: string, b: Box, moving: boolean) => {
    const cv = itemPic(LP, svg, b, sc)
    cv.style.cssText = `position:absolute;left:${(b.x0 * sc).toFixed(1)}px;top:${(b.y0 * sc).toFixed(1)}px;width:${((b.x1 - b.x0) * sc).toFixed(1)}px;height:${((b.y1 - b.y0) * sc).toFixed(1)}px${moving ? ';will-change:transform' : ''}`
    inner.appendChild(cv)
    return cv
  }
  put(spec.shadow.replace(/<polygon /g, '<polygon fill="#1d2a10" '), spec.box, false).style.opacity = '.26'   // הצל: שקיפות על התמונה (הצבע על קבוצה לא נתמך בציור)
  put(spec.still.svg, spec.still.box, false)
  const movers = spec.movers.map(m => ({ el: put(m.svg, m.box, true) as HTMLElement, m, base: [m.box.x0 * sc, m.box.y0 * sc] as [number, number] }))
  let doorEl: HTMLDivElement | null = null
  const openDoor = () => {
    if (!spec.doorway || doorEl) return
    const w = spec.doorW, h = w * 1.5
    doorEl = document.createElement('div')
    doorEl.style.cssText = `position:absolute;left:${((spec.door[0] - w / 2) * sc).toFixed(1)}px;top:${((spec.door[1] - h) * sc).toFixed(1)}px;width:${(w * sc).toFixed(1)}px;height:${(h * sc).toFixed(1)}px;background:#3B3631;border-radius:999px 999px 0 0;transform-origin:0 50%`
    inner.appendChild(doorEl)
    doorEl.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 480, easing: 'ease-out', fill: 'both' })
  }
  const closeDoor = () => { doorEl?.remove(); doorEl = null }
  return { i, key, kind, sc, spec, ox, oy, side, el, inner, movers, openDoor, closeDoor }
}

/** מיקום המבנה ליחידת הגובה Y (המצלמה זזה עם התחנות) */
function placeEl(b: BItem, Y: number) {
  b.el.style.left = (b.ox * b.sc).toFixed(1) + 'px'
  b.el.style.top = ((b.oy - Y) * b.sc).toFixed(1) + 'px'
}

/** מבנה שמפוצץ: כל פאה (בצבע שלה) מתנתקת ומתעופפת, נופלת ונעלמת */
function explode(host: HTMLElement, b: BItem, Y: number) {
  const bx = b.spec.box, pad = 70, sc = b.sc
  const w = bx.x1 - bx.x0 + pad * 2, h = bx.y1 - bx.y0 + pad * 2, dpr = Math.min(2, window.devicePixelRatio || 1)
  const cv = document.createElement('canvas')
  cv.width = Math.ceil(w * sc * dpr); cv.height = Math.ceil(h * sc * dpr)
  cv.style.cssText = `position:absolute;left:${((b.ox + bx.x0 - pad) * sc).toFixed(1)}px;top:${((b.oy + bx.y0 - pad - Y) * sc).toFixed(1)}px;width:${(w * sc).toFixed(1)}px;height:${(h * sc).toFixed(1)}px;z-index:999;pointer-events:none`
  host.appendChild(cv)
  const ctx = cv.getContext('2d')!
  const cx = (bx.x0 + bx.x1) / 2, cy = (bx.y0 + bx.y1) * .6
  const area = (p: number[][]) => Math.abs(p.reduce((a, q, k) => { const r = p[(k + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1] }, 0)) / 2
  const all = b.spec.facets.map(f => ({ f, a: area(f.pts) })).filter(o => o.a > .6).sort((p, q) => q.a - p.a)
  // עד ~260 חלקים: הגדולים כולם, ומהקטנים דגימה
  const pick = all.length <= 260 ? all : [...all.slice(0, 130), ...all.slice(130).filter((_, k) => k % Math.ceil((all.length - 130) / 130) === 0)]
  const ps = pick.map(({ f }) => {
    const mx = f.pts.reduce((a, q) => a + q[0], 0) / f.pts.length, my = f.pts.reduce((a, q) => a + q[1], 0) / f.pts.length
    const dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy) || 1, sp = 60 + Math.random() * 120
    return { f, mx, my, x: 0, y: 0, vx: dx / d * sp + (Math.random() - .5) * 50, vy: dy / d * sp * .6 - 70 - Math.random() * 120, r: 0, vr: (Math.random() - .5) * 9, life: .9 + Math.random() * .6 }
  })
  const t0 = performance.now(); let prev = t0
  const step = (now: number) => {
    const dt = Math.min(.05, (now - prev) / 1000); prev = now
    const t = (now - t0) / 1000
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height)
    let alive = false
    for (const p of ps) {
      if (t > p.life) continue
      alive = true
      p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt
      const k = 1 - t / p.life
      ctx.setTransform(sc * dpr, 0, 0, sc * dpr, (p.mx + p.x - bx.x0 + pad) * sc * dpr, (p.my + p.y - bx.y0 + pad) * sc * dpr)
      ctx.rotate(p.r); ctx.scale(.35 + .65 * k, .35 + .65 * k)
      ctx.globalAlpha = Math.min(1, k * 1.6)
      ctx.fillStyle = p.f.fill
      ctx.beginPath()
      p.f.pts.forEach((q, j) => { const x = q[0] - p.mx, y = q[1] - p.my; if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y) })
      ctx.closePath(); ctx.fill()
    }
    if (alive) requestAnimationFrame(step); else cv.remove()
  }
  requestAnimationFrame(step)
  tone(150, .28, 'sawtooth', .05); tone(90, .35, 'sine', .08, .02)
}

/**
 * המפה של הילד: שביל שנבנה קדימה. כל תחנה שייכת לעולם (שיעור) שהיה כשהדמות הגיעה אליה; התחנות שלפניה — לעולם הנוכחי.
 * steps גדל ← הדמות הולכת לתחנה הבאה והמצלמה יורדת איתה; תחנה חדשה צצה מהערפל למטה.
 *
 * ביצועים: שלוש שכבות — קבועה (אדמה, שביל, עצמים: תמונה אחת על canvas, מצוירת פעם אחת לכל צעד, אחרי ההליכה),
 * חיה (הדמות והעצמים שעומדים לפניה, canvas קטנים) ועליונה (ערפל, אזורי לחיצה). המצלמה זזה ב-transform של CSS.
 * אסור להחזיר את השכבה הקבועה ל-svg בדף: ~10 אלף אלמנטים תקעו את הדף גם בלי תנועה.
 */
export default function WorldMap({ steps, worlds, lessonId, look, cheer, label, paused = false, startLabel, onStart, hand = false, onArrive, onNext, kinds, kind, buildKey, enterRef, portal = false, onPortal, handOnBuilding = false }: {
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
  /** נפתח פורטל מאחורי התחנה והדמות יוצאת ממנו (אחרי הסיפור); onPortal = יצאה, והפורטל נסגר */
  portal?: boolean
  onPortal?: () => void
  /** היד מצביעה על המבנה, לא על התחנה */
  handOnBuilding?: boolean
  /** לחיצה על התחנה הנוכחית (או על הדמות) = מתחילים את השלב */
  startLabel: string
  onStart?: () => void
  /** אצבע שמראה ללחוץ על התחנה הנוכחית */
  hand?: boolean
  /** הדמות סיימה ללכת לתחנה החדשה */
  onArrive?: () => void
  /** לבדיקה: לחיצה על התחנה הבאה = צעד (לראות את ההליכה והמפה) */
  onNext?: () => void
  /** המבנה של כל תחנה שעזבנו (kinds[i]) */
  kinds?: string[]
  /** המבנה של התחנה הנוכחית: הפעילות שהילד עומד להתחיל. משתנה (קטגוריה / שיעור) = המבנה מתפוצץ ונבנה אחר */
  kind?: Building
  /** מה עוד שינוי בו מפוצץ את המבנה גם כשהסוג זהה (השיעור) */
  buildKey?: string
  /** מי שמתחיל פעילות קורא לזה קודם: הדמות הולכת לדלת, היא נפתחת, והדמות נכנסת */
  enterRef?: MutableRefObject<((kind?: Building) => Promise<void>) | null>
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
  // טלפון (חלון צר): זום פנימה — רואים את התחנה של הדמות, את הבאה וקצת מעל ומתחת; המצלמה עוקבת גם לרוחב
  const phone = size.w < 560
  const scale = phone ? Math.max(size.w / W, Math.min(size.w / PHONE_W, size.h / (GAP * PHONE_SPAN))) : size.w / W
  const H = size.h / scale        // גובה החלון ביחידות svg
  const VW = Math.min(W, size.w / scale)   // רוחב החלון ביחידות svg
  const side = phone ? 0 : SIDE
  const clampX = (x: number) => Math.max(VW / 2 - side, Math.min(W - VW / 2 + side, x))
  /** כמה המצלמה יכולה לזוז מהתחנה אל המבנה: הדמות תמיד נשארת בחלון, גם כשהמבנה רחב ממנו (מקדש בטלפון) */
  const maxOff = Math.min(VW / 2 - 42, 160)

  // ---- המבנה של התחנה הנוכחית, ומרכז הקבוצה: תחנה + דמות + מבנה יושבים במרכז החלון ----
  const curSpec = useMemo(() => (LP && kind ? buildingSpec(LP, kind) : null), [LP, kind])
  const curPlace = curSpec ? placeBuilding(curSpec, px(steps), py(steps), W) : null
  const focus = (() => {
    const x = px(steps), y = py(steps)
    if (!curSpec || !curPlace) return { x: clampX(x), y: y - HERO_H / 2, rot: 0 }
    const b = curSpec.box, pad = 16   // השוליים שב-box
    const x0 = Math.min(x - 34, curPlace.x + b.x0 + pad), x1 = Math.max(x + 34, curPlace.x + b.x1 - pad)
    const y0 = curPlace.y + b.y0 + pad, y1 = Math.max(y + 19, curPlace.y + b.y1 - pad)
    const dx = Math.max(-maxOff, Math.min(maxOff, (x0 + x1) / 2 - x))
    // בטלפון הדמות לא יורדת מתחת ל-64% מהגובה: מתחתיה הבועה
    const up = phone ? Math.min(y - (y0 + y1) / 2, H * .14) : y - (y0 + y1) / 2
    const d = doorOf(curSpec, curPlace.side)
    return { x: clampX(x + dx), y: y - up, rot: faceTo(curPlace.x + d[0] - x, curPlace.y + d[1] - y) }
  })()
  const focusRef = useRef(focus)
  useLayoutEffect(() => { focusRef.current = focus })

  const worldFor = (st: number) => (i: number) => (i < worlds.length && i <= st ? worlds[Math.max(0, i)] : lessonId)
  const worldAt = worldFor(steps)
  const { hi, fogY, Y0, Y1, LH } = geom(steps, H)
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
    const k = i + ':' + id + ':' + side
    let s = cache.current.get(k)
    if (s == null) {
      s = segmentOf(LP, i, id, side); cache.current.set(k, s)
      // זיכרון: שומרים רק את הקטעים האחרונים (אחרי הרבה תחנות האתר קרס)
      if (cache.current.size > 24) cache.current.delete(cache.current.keys().next().value!)
    }
    return s
  }
  /** הקטעים סביב תחנה st: מה שבנוי, ועוד קטע אחד שצמרות העצים שלו מציצות מעל תחילת הערפל */
  const itemsOf = (st: number, lo = geom(st, H).lo) => {
    const g = geom(st, H), wAt = worldFor(st), out: Item[] = []
    for (let i = lo; i <= g.hi + 1; i++) out.push(...segOf(i, wAt(i)).items)
    return out.sort((a, c) => a.y - c.y)
  }
  const worldsKey = worlds.join(',')
  const items = useMemo(() => itemsOf(steps),
  // eslint-disable-next-line react-hooks/exhaustive-deps -- itemsOf נגזר מאלה
  [LP, steps, lessonId, worldsKey, H, side])


  // ---- המצלמה: transform על השכבות ----
  const pos = useRef(steps)          // איפה הדמות עכשיו (u)
  const cam = useRef<number | null>(null)
  const camX = useRef<number | null>(null)
  const geo = useRef({ Y0, scale, VW })
  const lastT = useRef('')
  const applyCam = () => {
    const el = worldRef.current
    if (!el || cam.current == null) return
    const g = geo.current, cx = camX.current ?? W / 2
    const tr = `translate3d(${(-(cx - g.VW / 2) * g.scale).toFixed(2)}px,${((g.Y0 - cam.current) * g.scale).toFixed(2)}px,0)`
    if (tr !== lastT.current) { el.style.transform = tr; lastT.current = tr }
  }
  useLayoutEffect(() => {
    geo.current = { Y0, scale, VW }
    if (cam.current == null) cam.current = focus.y - H / 2
    camX.current = camX.current == null ? focus.x : clampX(camX.current)
    applyCam()
  })

  // ---- הדמות, החיות והעצמים שלפניהן: לולאה אחת, בלי רינדור של React בכל פריים ----
  const pausedRef = useRef(paused)
  useEffect(() => { pausedRef.current = paused })
  const portalRef = useRef(portal), onPortalRef = useRef(onPortal), portalEl = useRef<HTMLDivElement>(null)
  useEffect(() => { portalRef.current = portal; onPortalRef.current = onPortal })
  const blds = useRef(new Map<number, BItem>())
  /** עבודת הכנה מחכה שהדמות תגיע: באמצע ההליכה היא תוקעת אותה */
  const afterWalk = (fn: () => void) => {
    const id = window.setInterval(() => { if (pos.current >= steps - .001 || pausedRef.current) { clearInterval(id); fn() } }, 400)
    return () => clearInterval(id)
  }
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
    const ringEl = spriteEl(live, svgEl(), 72, 34, sc, false)
    ringEl.setAttribute('viewBox', '-36 -17 72 34'); ringEl.style.zIndex = '0'
    // הפעימה על האלמנט עצמו (scale/opacity): הכרטיס הגרפי מזיז אותה בלי לצייר מחדש
    ringEl.innerHTML = `<polygon points="${[0, 1, 2, 3, 4, 5].map(k => (Math.cos(k * 1.0472) * 34).toFixed(1) + ',' + (Math.sin(k * 1.0472) * 14.5).toFixed(1)).join(' ')}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`
    ringEl.classList.add('m-ring')
    ringEl.style.left = ((px(steps) - 36) * sc).toFixed(1) + 'px'; ringEl.style.top = ((py(steps) - 17 - Y) * sc).toFixed(1) + 'px'   // בלי transform: ה-scale של הפעימה היה מכפיל אותו

    const b = LP.bounds(LP.facets(LP.hero({}, { size: 100, pose: 'stand', t: 0 }), LP.camera({ a: TILT })))
    const hvb = [b.x - 14, b.y - 16, b.w + 28, b.h + 20]
    const HH = phone ? HERO_H * 2 : HERO_H
    const hw = HH * hvb[2] / hvb[3]
    const hero = spriteEl(live, document.createElement('div'), hw, HH, sc, true)
    hero.style.transformOrigin = '50% 100%'
    const { paint, stop } = sprite(LP, hero, hvb)
    // הצל של הדמות: אלמנט משלו מתחתיה, זז איתה
    const heroShadow = spriteEl(live, svgEl(), hw, HH, sc, true)
    heroShadow.setAttribute('viewBox', hvb.map(n => n.toFixed(1)).join(' ')); heroShadow.style.zIndex = '1'; heroShadow.style.transformOrigin = '50% 100%'
    heroShadow.innerHTML = `<g fill="#1d2a10" opacity=".26">${LP.castShadow(LP.hero(lookRef.current, { size: 100, pose: 'stand', t: 0 }), shadowCam(LP.camera({ a: TILT })))}</g>`
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches


    // ---- כניסה למבנה: הדמות הולכת לדלת, הדלת נפתחת, הדמות נכנסת (ואז הפעילות מתחילה) ----
    type En = { phase: 'walk' | 'open' | 'in'; t0: number; from: [number, number]; to: [number, number]; ms: number; b: any; resolve: () => void; rot: number; doorRot: number }
    let en: En | null = null
    for (const b of blds.current.values()) b.closeDoor()    // חזרנו למפה: הדלתות סגורות
    // want: המבנה שהילד בחר הרגע (קטגוריה אחרת) — מחכים שיבנה, וההליכה אל הדלת שלו
    if (enterRef) enterRef.current = still ? null : (want?: Building) => new Promise<void>(resolve => {
      const t = performance.now()
      const go = () => {
        const b = blds.current.get(steps)
        if (want && b?.kind !== want && performance.now() - t < 1200) { requestAnimationFrame(go); return }
        if (!b || pos.current < steps - .01 || en) { resolve(); return }
        const d0 = doorOf(b.spec, b.side), door: [number, number] = [b.ox + d0[0], b.oy + d0[1] + 10], from: [number, number] = [px(steps), py(steps)]
        en = { phase: 'walk', t0: performance.now() + (want && performance.now() - t > 30 ? 350 : 0), from, to: door, ms: Math.max(700, Math.min(1700, Math.hypot(door[0] - from[0], door[1] - from[1]) * 15)), b, resolve,
          // בדרך — אל הדלת; ליד הדלת — אל המבנה עצמו: במקדש הכניסה מהצד, ובשאר הדלת מאחור (הדמות עם הגב אלינו)
          rot: faceTo(door[0] - from[0], door[1] - from[1]), doorRot: b.spec.sideDoor ? b.side * 1.2 : (door[0] >= from[0] ? 1 : -1) * Math.PI }
      }
      go()
    })

    const t0 = performance.now()
    let portalAt = 0
    let raf = 0, last = 0, from = pos.current, walkStart = 0, wave = 0
    const camFrom = { x: camX.current ?? focusRef.current.x, y: (cam.current ?? focusRef.current.y - H / 2) + H / 2 }   // מאיפה המצלמה יוצאת
    let yaw: number | null = null
    const target = steps
    if (still && from < target) setTimeout(() => arriveRef.current?.(), 0)
    if (from > target || still || portalRef.current) from = target          // איפוס / בלי תנועה / יוצאת מפורטל: קפיצה
    // יוצאים לדרך רק כשהנוף של התחנה מצויר: ציור באמצע ההליכה תקע אותה, והתמונה הקודמת לא מכסה את כל הדרך (פס לבן בצד)
    const landKey = picKey(steps)
    const dur = Math.min(4, target - from) * WALK_MS
    let stepN = -1

    // העצמים שעומדים באזור של הדמות או של חיה: עותק שלהם בשכבה החיה, ממוין לפי עומק
    const heroArea: (Box & { foot: number })[] = []
    for (let u = Math.min(from, target) - .1; u <= target + .1; u += .08) heroArea.push({ x0: px(u) - hw / 2, x1: px(u) + hw / 2, y0: py(u) - HH + 6, y1: py(u) + 6, foot: py(u) })
    const areas = heroArea
    const actors: Actor[] = [{ key: py(from), el: hero }]
    for (const it of items) {
      if (!areas.some(a => it.y > a.foot && overlap(a, it.box))) continue   // רק מה שיכול לעמוד לפני הדמות/החיה
      const bx = { x0: it.box.x0 - 2, y0: it.box.y0 - 2, x1: it.box.x1 + 2, y1: it.box.y1 + 2 }
      const el = spriteEl(live, itemPic(LP, it.svg, bx, sc), bx.x1 - bx.x0, bx.y1 - bx.y0, sc, false)
      put(el, bx.x0, bx.y0)
      actors.push({ key: it.y, el })
    }
    const zs = new Map<HTMLElement, string>()
    const sort = () => {
      for (const a of actors) {
        const z = String(Math.round(a.key * 4) + 100000)
        if (zs.get(a.el) !== z) { zs.set(a.el, z); a.el.style.zIndex = z }
      }
    }

    const frame = (now: number) => {
      const t = (now - t0) / 1000
      let u = from, trip = from < target ? 0 : 1, pose = 'stand', expression: string | undefined = 'happy'
      if (from < target && !walkStart && (shown.current?.key === landKey || now - t0 > 4000)) walkStart = now + 40
      if (from < target && walkStart) {
        const k = Math.max(0, Math.min(1, (now - walkStart) / dur))
        const e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
        u = from + (target - from) * e; trip = e
        if (k > 0 && k < 1) pose = 'walk'
        if (k >= 1) { from = target; wave = now; arriveRef.current?.() }
      }
      if (cheerRef.current) { pose = 'cheer'; expression = 'joy' }
      else if (wave && now - wave < 1800) { pose = 'wave'; expression = 'joy' }
      pos.current = u
      let x = px(u), y = py(u), rotOv: number | null = null
      let hs = 1, ho = 1
      if (portalRef.current && !still) {   // הפורטל נפתח (עד 600), הדמות קופצת ממנו קדימה אל התחנה (עד 1500), והוא נסגר
        if (shown.current?.key === landKey || now - t0 > 4000) portalAt ||= now
        const dt = portalAt ? now - portalAt : 0, k = Math.max(0, Math.min(1, (dt - 700) / 800))
        hs = .15 + .85 * k; ho = dt > 700 ? 1 : 0
        y -= (1 - k) * 46 + Math.sin(k * Math.PI) * 26
        if (k > 0) { pose = k < 1 ? 'jump' : 'cheer'; expression = 'joy'; rotOv = 0 }
        if (portalEl.current) portalEl.current.dataset.open = portalAt && dt < 1900 ? '1' : ''
        if (dt > 2500) { portalRef.current = false; onPortalRef.current?.() }
      } else if (portalRef.current) { portalRef.current = false; onPortalRef.current?.() }
      if (en) {
        const e: En = en, dt = now - e.t0
        if (e.phase === 'walk') {
          const k = Math.max(0, Math.min(1, dt / e.ms)), ez = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
          x = e.from[0] + (e.to[0] - e.from[0]) * ez; y = e.from[1] + (e.to[1] - e.from[1]) * ez
          if (k > 0) { pose = 'walk'; rotOv = e.rot }
          if (k >= 1) { e.phase = 'open'; e.t0 = now }
        } else if (e.phase === 'open') {
          x = e.to[0]; y = e.to[1]; pose = 'stand'; rotOv = e.doorRot
          if (dt > 380) { e.phase = 'in'; e.t0 = now }
        } else if (e.b.kind === 'islands') {   // קופצת אל הפורטל
          const k = Math.min(1, dt / 520)
          x = e.to[0]; y = e.to[1] - Math.sin(k * Math.PI) * 30 - k * 26; pose = 'jump'; rotOv = e.doorRot
          if (k >= 1) { en = null; e.resolve() }
        } else {
          x = e.to[0]; y = e.to[1]; pose = 'stand'; rotOv = e.doorRot
          if (dt > 120) { en = null; e.resolve() }
        }
      }
      hero.style.opacity = heroShadow.style.opacity = String(ho)
      const hT = `translate3d(${((x - hw / 2) * sc).toFixed(1)}px,${((y - HH + 6 - Y) * sc).toFixed(1)}px,0) scale(${hs.toFixed(3)})`
      hero.style.transform = heroShadow.style.transform = hT
      // צעדים על השביל: צליל רך בכל דריכה
      if (pose === 'walk') {
        const n = Math.floor(t * LEG_HZ * 2)
        if (n !== stepN) { if (stepN >= 0) footstep(n); stepN = n }
      } else stepN = -1
      actors[0].key = y + 4 + (en ? 40 : 0)
      // המצלמה: מרכז הקבוצה (תחנה + דמות + מבנה) במרכז החלון; בהליכה עוברת אליו יחד עם הדמות
      const fc = focusRef.current
      const goal = camFrom.y + (fc.y - camFrom.y) * trip - H / 2
      cam.current = cam.current == null || still ? goal : Math.abs(goal - cam.current) < .05 ? goal : cam.current + (goal - cam.current) * .12
      const gx = camFrom.x + (fc.x - camFrom.x) * trip
      camX.current = camX.current == null || still ? gx : Math.abs(gx - camX.current) < .05 ? gx : camX.current + (gx - camX.current) * .12
      applyCam()
      if (now - last > 45) {
        last = now
        // הליכה ועמידה מהמטמון (שלב בצעד / בנשימה); נפנוף וחגיגה — חיים, הם קצרים
        const lk = JSON.stringify(lookRef.current)
        const live = pose !== 'walk' && pose !== 'stand'
        const fk = pose === 'walk' ? Math.floor(((t * LEG_HZ) % 1) * STEP_FRAMES) : pose === 'stand' ? Math.floor(((t * 2.2 / 6.283) % 1) * 6) : t.toFixed(2)
        // בהליכה הדמות פונה לכיוון השביל (שלושה רבעים): מלפנים תנועת הרגליים כמעט לא נראית, והיא נראית מחליקה
        // בתחנה היא פונה אל דלת המבנה; בחגיגה — אלינו. הסיבוב הדרגתי, ומעוגל כדי שהפריימים יישמרו במטמון
        const want = rotOv ?? (pose === 'walk' ? walkRot(u) : pose === 'cheer' || from < target ? 0 : fc.rot)
        yaw = yaw == null || still || Math.abs(want - yaw) < .06 ? want : yaw + (want - yaw) * .35
        const q = pose === 'walk' ? .25 : .125, rot = Math.round(yaw / q) * q
        paint(live ? 'x' + now : lk + pose + fk + expression + rot, () => LP.hero(lookRef.current, { size: 100, pose, t: pose === 'walk' ? +fk / STEP_FRAMES / 1.5 : pose === 'stand' ? +fk / 6 * 6.283 / 2.2 : t, rot, expression }))
        sort()
      }
      raf = requestAnimationFrame(frame)
    }
    sort()
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); stop(); live.replaceChildren(); if (enterRef) enterRef.current = null; if (en) en.resolve() }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- worlds / lessonId / items: נבנים מחדש עם הצעד
  }, [LP, steps, H, paused, items, scale, VW, phone])

  // ---- הכנה מראש בזמן מת: הקטע הבא של המפה ופריימי ההליכה, כדי שהצעד הבא לא ייתקע ----
  useEffect(() => {
    if (!LP || paused) return
    const idle = (fn: () => void) => 'requestIdleCallback' in window
      ? (window as any).requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 600) as unknown as number
    const cancel = (h: number) => 'cancelIdleCallback' in window ? (window as any).cancelIdleCallback(h) : clearTimeout(h)
    const lk = JSON.stringify(look)
    // הקטעים שהצעד הבא צריך ופריימי ההליכה
    const jobs: (() => void)[] = [1, 2].map(d => () => segOf(hi + d, worldAt(hi + d)))
    const rots = new Set<number>()
    for (let u = steps; u <= steps + 1; u += .05) rots.add(walkRot(u))
    for (const rot of rots) for (let fk = 0; fk < STEP_FRAMES; fk++) jobs.push(() => frameOf(LP, lk + 'walk' + fk + 'happy' + rot, () => LP.hero(look, { size: 100, pose: 'walk', t: fk / STEP_FRAMES / 1.5, rot, expression: 'happy' })))
    let h = 0
    const next = () => { const job = jobs.shift(); if (!job) return; job(); h = idle(next) }
    const off = afterWalk(() => { h = idle(next) })
    return () => { off(); cancel(h) }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- segOf / worldAt נגזרים מאלה
  }, [LP, hi, steps, paused, look, lessonId, worldsKey])

  // ---- השכבה הקבועה: תמונה אחת על canvas לכל צעד ----
  // כשהשכבה הייתה svg בדף (~10 אלף אלמנטים) הדפדפן עבד עליה גם בלי תנועה, והכול נתקע.
  // הציור לוקח רגע, אז את התמונה של הצעד הבא מציירים מראש בזמן מת, והחלפה היא רק החלפת אלמנט (בלי ריצוד).
  /** מאיפה הדמות יוצאת אל תחנה st: בדרך כלל התחנה שלפניה, ורחוק יותר אם התקדמו כמה תחנות בבת אחת */
  const startOf = (st: number) => st === steps ? Math.max(st - 4, Math.min(st - 1, pos.current)) : st - 1
  const layerOf = (st: number) => {
    const g = geom(st, H), wAt = worldFor(st), q = (n: number) => +n.toFixed(1)
    const back = (st - 1 - startOf(st)) * GAP      // התמונה מכסה את כל הדרך של ההליכה
    if (back > 0) { g.Y0 -= back; g.LH += back; g.lo = Math.max(LOW, Math.floor((g.Y0 - TOP) / GAP - .5)) }
    const bands: { y: number; h: number; fill: string; i: number; id: string }[] = []
    for (let i = Math.max(0, g.lo - 1); i <= g.hi + 3; i++) {
      const id = wAt(i)
      bands.push({ i, id, y: i === 0 ? -2000 : py(i - .5) - 3, h: i === 0 ? 2003 + py(.5) : GAP + 6, fill: colorOf(id).base })
    }
    let ground = '<defs>'
    bands.forEach((b, k) => { if (k > 0 && bands[k - 1].id !== b.id) ground += `<linearGradient id="m-join${b.i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bands[k - 1].fill}"/><stop offset="1" stop-color="${b.fill}"/></linearGradient>` })
    ground += '</defs>'
    for (const b of bands) ground += `<rect x="${-SIDE - 10}" y="${q(b.y)}" width="${W + SIDE * 2 + 20}" height="${q(b.h)}" fill="${b.fill}"/>`
    bands.forEach((b, k) => { if (k > 0 && bands[k - 1].id !== b.id) ground += `<rect x="${-SIDE - 10}" y="${q(b.y - GAP * .6)}" width="${W + SIDE * 2 + 20}" height="${GAP * 1.2}" fill="url(#m-join${b.i})"/>` })
    for (const b of bands) ground += patches(b.i, colorOf(b.id))
    for (let i = g.lo; i <= g.hi; i++) ground += segOf(i, wAt(i)).flat
    for (let i = Math.max(0, g.lo); i <= g.hi; i++) ground += hexSvg(i, i < st ? 'done' : i === st ? 'cur' : 'next')
    const its = itemsOf(st, g.lo)
    return { ...g, ground, shadows: its.map(it => it.shadow).join(''), items: its }
  }
  // מפתח לתמונה: התחנה, העולמות שבה וגודל החלון (העולם של תחנה עתידית = השיעור הנוכחי, כך שהמפתח שהוכן מראש מתאים)
  const picKey = (st: number) => {
    const g = geom(st, H), wAt = worldFor(st), ids: string[] = []
    for (let i = Math.max(0, g.lo - 1); i <= g.hi + 3; i++) ids.push(wAt(i))
    return `${st}|${ids.join(',')}|${Math.round(size.w)}x${Math.round(size.h)}`
  }

  type Pic = { key: string; st: number; cv: HTMLCanvasElement; y0: number; lh: number; x0: number; xw: number }
  const ready = useRef(new Map<string, Pic>())
  const shown = useRef<Pic | null>(null)
  const staticRef = useRef<HTMLDivElement>(null)
  const [loaded, setLoaded] = useState(false)
  const now = useRef({ Y0, scale })
  const place = () => {
    const p = shown.current
    if (!p) return
    p.cv.style.top = ((p.y0 - now.current.Y0) * now.current.scale).toFixed(1) + 'px'
    p.cv.style.left = (p.x0 * now.current.scale).toFixed(1) + 'px'
    p.cv.style.width = (p.xw * now.current.scale).toFixed(1) + 'px'
    p.cv.style.height = (p.lh * now.current.scale).toFixed(1) + 'px'
  }
  useLayoutEffect(() => { now.current = { Y0, scale }; place() })
  const show = (p: Pic) => {
    if (shown.current === p) return
    const first = !shown.current
    shown.current = p
    place()                                   // קודם המיקום, ואז ההחלפה — באותה משימה, בלי פריים באמצע
    if (first) { p.cv.style.opacity = '0'; p.cv.style.transition = 'opacity .7s ease' }
    staticRef.current?.replaceChildren(p.cv)
    if (first) { void p.cv.offsetWidth; p.cv.style.opacity = '1'; setLoaded(true) }   // כניסה ראשונה: פייד רך
  }
  const free = (p: Pic) => { p.cv.width = p.cv.height = 0 }
  // זיכרון: כל תמונה ~10–30MB; שומרים רק את המוצגת ואת המפתחות שביקשו
  const keepOnly = (keys: string[]) => {
    for (const [k, p] of ready.current) if (!keys.includes(k) && p !== shown.current) { free(p); ready.current.delete(k) }
  }

  /**
   * מצייר את השכבה של תחנה st בחתיכות קטנות (אדמה, צללים, ועצמים בקבוצות), כל אחת במשימה משלה — כך הדף לא קופא.
   * calm: בזמן מת (requestIdleCallback). מחזיר null אם בוטל באמצע.
   */
  const paintLayer = async (st: number, dead: () => boolean, calm: boolean): Promise<Pic | null> => {
    const L = layerOf(st)
    // לרוחב: רק מה שהמצלמה יכולה לראות בהליכה אל התחנה (בטלפון — רצועה צרה; במחשב — הכול)
    // המצלמה בין התחנה לצד המבנה שלה; ואם היא כבר במקום אחר — גם משם
    let lx = W, rx = 0
    const see = (c: number) => { lx = Math.min(lx, clampX(c)); rx = Math.max(rx, clampX(c)) }
    if (st === steps && camX.current != null) see(camX.current)
    for (let u = startOf(st); u <= st + .001; u += .1) { see(px(u)); see(px(u) + buildSide(Math.round(u)) * maxOff) }
    const X0 = Math.max(-SIDE - 10, lx - VW / 2 - 60), X1 = Math.min(W + SIDE + 10, rx + VW / 2 + 60)
    // בטלפון תמונה קלה יותר
    let dpr = Math.min(phone ? 1.5 : 2, window.devicePixelRatio || 1)
    const cssW = (X1 - X0) * scale, cssH = L.LH * scale, budget = phone ? 3e6 : 6e6
    if (cssW * cssH * dpr * dpr > budget) dpr = Math.sqrt(budget / (cssW * cssH))
    const pw = Math.round(cssW * dpr), ph = Math.round(cssH * dpr), k = pw / (X1 - X0)
    const cv = document.createElement('canvas')
    cv.className = 'm-static'
    cv.width = pw; cv.height = ph
    const ctx = cv.getContext('2d')!
    const full = { x0: X0, y0: L.Y0, x1: X1, y1: L.Y1 }
    const chunks: { m: string; b: Box; alpha?: number }[] = [{ m: L.ground, b: full }, { m: L.shadows, b: full, alpha: .26 }]
    // עצמים: קבוצות לפי מספר פוליגונים, בסדר העומק (הקבוצה הבאה מצוירת מעל הקודמת — כמו בשכבה אחת)
    let cur: { m: string; b: Box } | null = null, n = 0
    for (const it of L.items) {
      if (it.box.y1 < L.Y0 || it.box.y0 > L.Y1 || it.box.x1 < X0 || it.box.x0 > X1) continue
      if (!cur || n > 700) { cur = { m: '', b: { ...it.box } }; chunks.push(cur); n = 0 }
      cur.m += it.svg; n += it.svg.length / 60
      cur.b = { x0: Math.min(cur.b.x0, it.box.x0), y0: Math.min(cur.b.y0, it.box.y0), x1: Math.max(cur.b.x1, it.box.x1), y1: Math.max(cur.b.y1, it.box.y1) }
    }
    const pause = () => new Promise<void>(res => calm && 'requestIdleCallback' in window
      ? (window as any).requestIdleCallback(() => res(), { timeout: 500 }) : setTimeout(res, 0))
    for (const c of chunks) {
      await pause()
      if (dead()) { free({ cv } as Pic); return null }
      const b = { x0: Math.max(c.b.x0, X0), y0: Math.max(c.b.y0, L.Y0), x1: Math.min(c.b.x1, X1), y1: Math.min(c.b.y1, L.Y1) }
      const bw = Math.ceil((b.x1 - b.x0) * k), bh = Math.ceil((b.y1 - b.y0) * k)
      if (bw < 1 || bh < 1 || !c.m) continue
      const url = URL.createObjectURL(new Blob([`<svg xmlns="${NS}" width="${bw}" height="${bh}" viewBox="${b.x0} ${b.y0} ${b.x1 - b.x0} ${b.y1 - b.y0}" preserveAspectRatio="none">${c.m}</svg>`], { type: 'image/svg+xml' }))
      try {
        const img = new Image()
        img.src = url
        await img.decode()
        if (dead()) { free({ cv } as Pic); return null }
        ctx.globalAlpha = c.alpha ?? 1
        ctx.drawImage(img, (b.x0 - X0) * k, (b.y0 - L.Y0) * k, bw, bh)
      } catch { /* חתיכה שלא נטענה — מדלגים */ } finally { URL.revokeObjectURL(url) }
    }
    return { key: picKey(st), st, cv, y0: L.Y0, lh: L.LH, x0: X0, xw: X1 - X0 }
  }

  useEffect(() => {
    if (!LP) return
    let dead = false, timer = 0, off = () => {}
    const isDead = () => dead
    const key = picKey(steps)
    const ahead = () => {
      // הצעד הבא: בזמן מת, אחרי שההליכה נגמרה, בחתיכות קטנות
      off = afterWalk(() => {
        const k2 = picKey(steps + 1)
        if (ready.current.has(k2)) return
        paintLayer(steps + 1, isDead, true).then(p => {
          if (!p) return
          if (dead) { free(p); return }
          ready.current.set(k2, p); keepOnly([key, k2])
        })
      })
    }
    const go = (calm: boolean) => paintLayer(steps, isDead, calm).then(p => {
      if (!p) return
      if (dead) { free(p); return }
      ready.current.set(key, p); show(p); keepOnly([key]); ahead()
    })
    const have = ready.current.get(key)
    if (have) { show(have); keepOnly([key]); ahead() }
    // רק גודל החלון השתנה (זום): התמונה הקיימת נמתחת מיד, והציור החדש אחרי שהזום נרגע
    else if (shown.current?.st === steps) timer = window.setTimeout(() => go(true), 350)
    // לחיצות מהירות: מחכים רגע, כדי לא לצייר כל תחנה בדרך
    else if (shown.current) timer = window.setTimeout(() => go(false), 150)
    else go(false)
    return () => { dead = true; clearTimeout(timer); off() }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- paintLayer / picKey נגזרים מאלה
  }, [LP, steps, size.w, size.h, lessonId, worldsKey])
  // יציאה מהעמוד: משחררים את כל התמונות
  useEffect(() => {
    const all = ready.current
    return () => { for (const p of all.values()) p.cv.width = p.cv.height = 0; all.clear() }
  }, [])

  // ---- המבנים: לכל תחנה שעזבנו המבנה של מה שנעשה בה, ולתחנה הנוכחית — של מה שהילד עומד להתחיל ----
  const bldRef = useRef<HTMLDivElement>(null)
  const loadedRef = useRef(false)
  useEffect(() => { loadedRef.current = loaded })
  const kindsKey = (kinds ?? []).join(',')
  useLayoutEffect(() => {
    const host = bldRef.current
    if (!LP || !host) return
    const map = blds.current
    const want = new Map<number, { kind: Building; key: string }>()
    if (kind) want.set(steps, { kind, key: kind + '@' + (buildKey ?? '') })
    for (const [i, b] of [...map]) {
      const w = want.get(i)
      const gone = !w || b.sc !== scale || w.key !== b.key
      if (!gone) continue
      // הפיצוץ: המבנה של התחנה הנוכחית הוחלף במבנה אחר (קטגוריה / שיעור שונו) — לא בזום ולא כשעוברים תחנה
      if (b.sc === scale && loadedRef.current && ((w && i === steps) || (!w && i === steps - 1))) explode(host, b, Y0)
      b.el.remove(); map.delete(i)
    }
    for (const [i, w] of want) {
      let b = map.get(i)
      if (!b) {
        b = mountBuilding(LP, host, i, w.kind, w.key, scale)
        map.set(i, b)
        // בנייה: המבנה החדש של התחנה הנוכחית גדל מהקרקע (אחרי הפיצוץ של הקודם)
        if (i === steps && loadedRef.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
          b.inner.animate([{ transform: 'scale(.15)', opacity: 0 }, { transform: 'scale(1.07)', opacity: 1, offset: .62 }, { transform: 'scale(1)', opacity: 1 }], { duration: 700, delay: 260, easing: 'ease-out', fill: 'both' })
      }
      placeEl(b, Y0)
    }
  }, [LP, steps, kind, buildKey, kindsKey, scale, Y0, H])
  // הספינה מפליגה בין הגדות והאיים מרחפים: תנועה מתוכנתת על תמונות שצוירו מראש (אלמנט זז, בלי ציור מחדש)
  useEffect(() => {
    if (!LP || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (pausedRef.current) return
      const t = now / 1000
      for (const b of blds.current.values()) for (const mv of b.movers) {
        if (mv.m.type === 'ship') {
          const ph = t * Math.PI * 2 / 52 + mv.m.phase
          mv.el.style.transform = `translate3d(${(Math.sin(ph) * mv.m.amp * b.sc).toFixed(2)}px,${(Math.sin(t * 1.7) * .9 * b.sc).toFixed(2)}px,0) scaleX(${Math.cos(ph) >= 0 ? 1 : -1})`
        } else mv.el.style.transform = `translate3d(0,${(Math.sin(t * Math.PI * 2 / 6.5 + mv.m.phase) * mv.m.amp * b.sc).toFixed(2)}px,0)`
      }
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [LP])
  // יציאה מהעמוד
  useEffect(() => {
    const all = blds.current
    return () => { for (const b of all.values()) b.el.remove(); all.clear() }
  }, [])

  const layer = { viewBox: vb, preserveAspectRatio: 'none' as const, 'aria-hidden': true }
  return (
    <div ref={boxRef} className="m-map" aria-label={label}>
      <div ref={worldRef} className="m-layers" style={{ height: LH * scale, width: W * scale }}>
        {/* קבועה: אדמה, שביל, תחנות, עצמים — תמונה אחת על canvas (לא אלפי אלמנטים בדף) */}
        <div ref={staticRef} aria-hidden />
        {/* המבנים: מתחת לדמות, מעל הנוף. נראים יחד עם הנוף (אחרי שהכול מוכן) */}
        <div ref={bldRef} className="m-bld" style={{ opacity: loaded ? 1 : 0 }} aria-hidden />
        {portal && <div ref={portalEl} className="m-portal" style={{ left: px(steps) * scale, top: (py(steps) - 6 - Y0) * scale, width: 88 * scale }} aria-hidden>{PORTAL}</div>}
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
          <rect x={-SIDE - 10} y={fogY} width={W + SIDE * 2 + 20} height={GAP * 2.2} fill="url(#m-fog)" />
          <rect x={-SIDE - 10} y={fogY + GAP * 2.2 - 1} width={W + SIDE * 2 + 20} height={Y1 - fogY} fill="#FFFEFA" />
          {onStart && (
            <g className="m-hit" role="button" tabIndex={0} aria-label={startLabel} onClick={onStart}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onStart() } }}>
              <ellipse cx={px(steps)} cy={py(steps) - 16} rx={40} ry={40} fill="transparent" />
            </g>
          )}
          {onStart && curSpec && curPlace && (
            <g className="m-hit" role="button" tabIndex={0} aria-label={startLabel} onClick={onStart}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onStart() } }}>
              <rect x={curPlace.x + curSpec.box.x0 + 8} y={curPlace.y + curSpec.box.y0 + 8} width={curSpec.box.x1 - curSpec.box.x0 - 16} height={curSpec.box.y1 - curSpec.box.y0 - 16} fill="transparent" />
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
        {/* כניסה ראשונה: עד שהנוף מצויר — עיגול טעינה סביב הדמות (הדמות כבר שם), ואז הנוף נכנס בפייד */}
        {!loaded && (
          <svg className="m-spin" viewBox="-40 -40 80 80" aria-hidden
            style={{ position: 'absolute', inset: 'auto', left: (px(steps) - 40) * scale, top: (py(steps) - 22 - 40 - Y0) * scale, width: 80 * scale, height: 80 * scale, zIndex: 3 }}>
            <circle r="34" fill="none" stroke="#000" strokeOpacity=".08" strokeWidth="5" />
            <circle r="34" fill="none" stroke="#5aaed6" strokeWidth="5" strokeLinecap="round" strokeDasharray="60 154" />
          </svg>
        )}
        {/* האצבע: היד של המשחקים; אלמנט קטן משלו מעל השכבות, כדי שהתנועה שלה לא תצייר מחדש שכבה גדולה */}
        {hand && onStart && LP && (() => {
          const h = LP.flat.hand() // היד של כל המשחקים (הספרייה); קצה האצבע על התחנה, או על המבנה עצמו, בצד של הדלת (בטלפון הצד השני שלו מחוץ למסך)
          const d = handOnBuilding && curSpec && curPlace ? doorOf(curSpec, curPlace.side) : null
          const [hx, hy] = d && curSpec && curPlace ? [curPlace.x + ((curSpec.box.x0 + curSpec.box.x1) / 2 + d[0]) / 2, curPlace.y + d[1] - 34] : [px(steps), py(steps) + 8]
          return (
            <svg className="m-hand m-hand-bob" viewBox={`0 0 ${h.w} ${h.h}`} aria-hidden dangerouslySetInnerHTML={{ __html: h.inner }}
              style={{ position: 'absolute', inset: 'auto', left: (hx - h.tip[0]) * scale, top: (hy - Y0) * scale, width: h.w * scale, height: h.h * scale, zIndex: 3, filter: 'drop-shadow(0 4px 4px rgba(0,0,0,.4))' }} />
          )
        })()}
      </div>
    </div>
  )
}

/** הפורטל של הסיפור ושל משחק החלל (practices/portals.html) */
const PORTAL = (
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
