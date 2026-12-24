// הציור של אזור: הקרקע והיער פעם אחת על canvas (פרוסות), וכל מה שהילד יכול לעמוד לפניו או מאחוריו כתמונה קטנה משלו.
import { TILT } from '@/components/course/mapBuildings'
import { shadowCam, type Box } from '@/components/course/mapArt'
import { GAP, STEP, type Barrier, type Field } from '@/lib/worlds/field'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

/** תמונה של עצם, ביחידות העולם ביחס לרגליים שלו */
export type Pic = { cv: HTMLCanvasElement; box: Box; shadow: string }
/** עצם במקום שלו. foot = העומק: מי שלמטה ממנו מצויר לפניו */
export type Thing = { pic: Pic; x: number; y: number; foot: number }
type Patch = { x: number; y: number; rx: number; ry: number; rot: number; light: boolean }
export type Scenery = { flat: { pic: Pic; x: number; y: number }[]; live: Thing[]; path: Path2D; road: number; patches: Patch[]; colors: { base: string; light: string; dark: string } }

const SHADOW = '#1d2a10', SHADOW_A = .26
/** כמה הקרקע נמשכת מתחת לחלון: המצלמה יורדת כשהחלון של הדמות פתוח */
export const BELOW = 280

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

/** @param H גובה החלון ביחידות העולם. k = פיקסלים ליחידה */
export function scenery(LP: any, f: Field, H: number, biomeName: string, k: number, seed: number): Scenery {
  const rand = LP.rng(seed * 97 + 5), biome = LP.biome(biomeName)
  const pics = new Map<string, Pic>()
  const pic = (key: string, make: () => any, ground = true) => {
    let p = pics.get(key)
    if (!p) { p = picture(LP, make(), k, ground); pics.set(key, p) }
    return p
  }
  const any = (n: number) => Math.floor(rand() * n)
  const tall = biome.decor.filter((d: any) => d.tall), low = biome.decor.filter((d: any) => !d.tall)
  const tree = (kind: number, h: number) => { const v = any(4); return pic(`tree${kind}|${v}|${h}`, () => sized(LP, size => tall[kind].make({ size, seed: v * 7 + 3 }), h)) }
  const bush = (h: number) => { const v = any(4); return pic(`bush${v}|${h}`, () => sized(LP, size => LP.make.bush({ size, seed: v + 2, mat: LP.mat.pine }), h)) }
  const flower = (kind: number, h: number) => pic(`flower${kind}|${h}`, () => sized(LP, size => LP.make.flower({ size, seed: kind + 1 }), h))

  const flat: Scenery['flat'] = [], live: Thing[] = []
  const stand = (p: Pic, x: number, y: number) => live.push({ pic: p, x, y, foot: y })
  // בלי עצים על הנחל, וגם לא משמאלו: הצל נופל ימינה
  const river = (x: number) => f.barriers.some(b => b.kind === 'river' && x > b.x - 118 && x < b.x + 66)

  // היער שמעל הרצועה: חורשות של מין אחד, צפוף ככל שמתרחקים
  const back: Scenery['flat'] = []
  for (let y = -10; y < f.top - 24; y += 24) for (let x = -20 + (y % 48 ? 22 : 0); x < f.length + 30; x += 44) {
    const px = x + (rand() - .5) * 26, py = Math.min(f.top - 26, y + (rand() - .5) * 14), edge = py > f.top - 60
    if (river(px) || (edge && rand() < .45)) continue
    const kind = tall.length > 1 && Math.sin(px / 210 + seed) > .25 ? 1 : 0
    back.push({ pic: tree(kind, edge ? 104 : 124), x: px, y: py })
  }
  // בשולי היער: גדם או בול עץ אחד, ושיחים
  const edgeLow = low.filter((d: any) => d.mk === 'stump' || d.mk === 'log')
  f.barriers.forEach((b, i) => {
    const x = b.x + STEP * (.4 + rand() * .2)
    if (edgeLow.length && i % 2) { const d = edgeLow[any(edgeLow.length)]; back.push({ pic: pic(d.id, () => d.make({ size: d.size * 100, seed: 4 })), x, y: f.top - 14 }) }
    for (let n = 0; n < 3; n++) back.push({ pic: bush(30 + any(2) * 8), x: x - 70 + n * 24, y: f.top - 16 + n * 3 })
  })
  flat.push(...back.sort((a, b) => a.y - b.y))

  // המחסומים: מהיער ועד מתחת לחלון, חוץ מהמעבר
  const end = H + BELOW
  for (const b of f.barriers) barrier(b)
  function barrier(b: Barrier) {
    const up = b.gap - GAP - 4, down = b.gap + GAP
    if (b.kind === 'river') {
      const len = (end + 260) / 2 / Math.sin(TILT)
      flat.unshift({ pic: pic('river', () => LP.make.water({ rx: 44, ry: len, seed: 3 }), false), x: b.x, y: end / 2 })
      // הגשר נמתח לעומק המעבר. המעקה הקדמי מצויר לפני מי שעובר
      const make = (front: boolean) => {
        const o = LP.make.bridge({ length: 128, width: 84, planks: 9, arch: 5, seed: 2 })
        o.meshes = o.meshes.filter((m: any) => m.v.every((p: number[]) => p[1] < -30) === front)
        o.meshes.forEach((m: any) => m.scale(1, 2 * (GAP + 8) / 84 / Math.sin(TILT), 1))
        return o
      }
      live.push({ pic: pic('bridge', () => make(false), false), x: b.x, y: b.gap, foot: -1 })
      live.push({ pic: pic('rail', () => make(true), false), x: b.x, y: b.gap, foot: down + 4 })
      return
    }
    if (b.kind === 'fence') {
      // זיגזג: גדר שנמשכת ישר לעומק נראית מכאן כמו עמוד אחד
      const DX = 34, DY = 40, piece = (y0: number, right: boolean) => live.push({
        pic: pic('fence' + right, () => LP.make.fence({ length: Math.hypot(DX, DY / Math.sin(TILT)), posts: 3, height: 50, rot: Math.atan2(DY / Math.sin(TILT), right ? -DX : DX), seed: 2 })),
        x: b.x, y: y0 + DY / 2, foot: y0 + DY })
      for (let y = up - DY, i = 0; y > f.top - 60; y -= DY, i++) piece(y, i % 2 === 0)
      for (let y = down + 4, i = 0; y < end; y += DY, i++) piece(y, i % 2 === 1)
      return
    }
    // סלעים וסבך: גושים צפופים. ליד המעבר נמוכים, כדי שיראו מי עומד בו
    const block = (y: number, near: boolean) => {
      const x = b.x + (rand() - .5) * 14
      if (b.kind === 'rocks') { const v = any(4), h = near ? 44 : 58; stand(pic(`rock${v}|${h}`, () => sized(LP, size => LP.make.rock({ size, h: .9, seed: v * 5 + 2 }), h)), x, y) }
      else if (near) { stand(bush(44), x - 14, y); stand(bush(38), x + 16, y + 5) }
      else stand(tree(0, 104), x, y)
    }
    const tallGap = b.kind === 'thicket' ? 130 : 60
    for (let y = up; y > f.top - 30; y -= b.kind === 'rocks' ? 26 : 24) block(y, up - y < 50)
    for (let y = down + (b.kind === 'rocks' ? 26 : 30); y < end; y += b.kind === 'rocks' ? 26 : 24) block(y, y - down < tallGap)
  }

  // פרחים באשכולות בשטח הפתוח: אחד גדול והשאר קטנים, רחוק מהשביל
  for (let i = 0; i <= f.barriers.length; i++) {
    const x0 = (f.barriers[i]?.x ?? f.portal.x + 40) - STEP / 2
    for (const [dx, k2] of [[-40 + rand() * 40, .1 + rand() * .12], [10 + rand() * 40, .84 + rand() * .12]]) {
      const cy = f.top + (f.bottom - f.top) * k2, kind = any(3)
      for (let n = 0; n < 5; n++) { const a = rand() * 6.283, d = n ? 9 + rand() * 15 : 0; stand(flower(kind, n ? 17 : 26), x0 + dx + Math.cos(a) * d, cy + Math.sin(a) * d * .5) }
    }
  }

  // השביל: עובר בכל המעברים ונגמר בפורטל
  const path = new Path2D(), stops2 = [{ x: -60, y: f.barriers[0].gap }, ...f.barriers.map(b => ({ x: b.x, y: b.gap })), f.portal]
  path.moveTo(stops2[0].x, stops2[0].y)
  stops2.slice(1).forEach((p, i) => { const q = stops2[i], m = (p.x - q.x) / 2; path.bezierCurveTo(q.x + m, q.y, p.x - m, p.y, p.x, p.y) })
  // כתמי אדמה רחבים ורכים
  const patches = Array.from({ length: Math.ceil(f.length / 190) + 6 }, (_, n) => n - 2).map(i => (
    { x: i * 190, y: end * (.42 + .2 * Math.sin(i * 2.3)), rx: 170, ry: 46 + 16 * Math.sin(i * 1.7), rot: .06 * Math.sin(i), light: i % 2 !== 0 }))
  return { flat, live, path, road: 34, patches, colors: groundColors(LP, biomeName) }
}
/** גווני העץ של השלטים (‎.w-board) */
export const woodVars = (LP: any): Record<string, string> => (LP ? Object.fromEntries(LP.mat.wood.stops.map((c: number[], i: number) => [`--wood${i}`, LP.rgb2hex(c)])) : {})
export function groundColors(LP: any, biomeName: string): Scenery['colors'] {
  const stops = LP.biome(biomeName).top.stops, hex = LP.rgb2hex
  return { base: hex(stops[2]), light: hex(stops[3] ?? stops[2]), dark: hex(stops[1]) }
}

/** פרוסה של הקרקע, מ-(x0, y0) ובגודל w על h: אדמה, כתמים, שביל, מים, צללים ויער */
export function groundTile(s: Scenery, x0: number, y0: number, w: number, h: number, k: number): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k)
  const c = cv.getContext('2d')!, world = (q: CanvasRenderingContext2D) => q.setTransform(k, 0, 0, k, -x0 * k, -y0 * k)
  world(c)
  c.fillStyle = s.colors.base; c.fillRect(x0, y0, w, h)
  for (const p of s.patches) {
    c.globalAlpha = p.light ? .16 : .1; c.fillStyle = p.light ? s.colors.light : s.colors.dark
    c.beginPath(); c.ellipse(p.x, p.y, p.rx, p.ry, p.rot, 0, 7); c.fill()
  }
  c.globalAlpha = .5; c.strokeStyle = s.colors.light; c.lineWidth = s.road; c.lineCap = c.lineJoin = 'round'; c.stroke(s.path); c.globalAlpha = 1
  const seen = (t: { pic: Pic; x: number; y: number }) => t.x + t.pic.box.x1 + 60 > x0 && t.x + t.pic.box.x0 - 60 < x0 + w && t.y + t.pic.box.y1 + 60 > y0 && t.y + t.pic.box.y0 - 60 < y0 + h
  const put = (t: { pic: Pic; x: number; y: number }) => c.drawImage(t.pic.cv, t.x + t.pic.box.x0, t.y + t.pic.box.y0, t.pic.box.x1 - t.pic.box.x0, t.pic.box.y1 - t.pic.box.y0)
  const flat = s.flat.filter(seen)
  flat.filter(t => !t.pic.shadow).forEach(put)
  // כל הצללים בשכבה אחת, כדי שחפיפה לא תכהה פעמיים
  const sh = document.createElement('canvas'); sh.width = cv.width; sh.height = cv.height
  const g = sh.getContext('2d')!
  g.fillStyle = SHADOW
  for (const t of [...flat, ...s.live.filter(seen)]) {
    world(g); g.translate(t.x, t.y)
    for (const m of t.pic.shadow.matchAll(/points="([^"]+)"/g)) g.fill(new Path2D('M' + m[1].replace(/ /g, 'L') + 'Z'))
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = SHADOW_A; c.drawImage(sh, 0, 0); c.restore()
  sh.width = sh.height = 0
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
/** יחידות עולם ליחידת ספרייה, לדמות בגובה h ליד הילד. כובע נחשב חצי: בלי זה הקוסם ענק, ועם כולו הגוף שלו קטן מהילד. אותו כלל בקרב (unitOf ב-practices/magicduel.html) */
export function scaleOf(LP: any, make: (p: any) => any, h: number) {
  const tall = (m: (p: any) => any) => LP.bounds(LP.facets(m({ pose: 'stand', t: 0 }), LP.camera({ a: TILT }))).h
  return 2 * h / (tall(make) + tall(p => LP.hero({}, { size: 100, ...p })))
}
