'use client'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Look } from '@/lib/shop/config'
import { worldOf } from '@/lib/course/path'
import { painter, useArt } from './LowPoly'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

// ---------- הגאומטריה של המפה: דרך מתפתלת שיורדת למטה (הדמות הולכת אלינו, הפנים שלה תמיד מולנו) ----------
const W = 600          // רוחב המפה ביחידות svg
const GAP = 150        // המרחק בין תחנות
const TOP = 110
/** כמה תחנות קדימה ״בנויות״ (מעבר להן — ערפל) */
export const AHEAD = 4
const BEHIND = 6
const px = (u: number) => W / 2 + 140 * Math.sin(u * .9 + .6)
const py = (u: number) => TOP + u * GAP
const HERO_H = 46      // גובה הדמות במפה (עץ ≈ פי 3 ממנה)
const TILT = .3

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

type Item = { y: number; svg: string }

/**
 * הקישוטים של קטע אחד בדרך (מחצי תחנה לפני ועד חצי אחרי): בכל צד ״אשכול״ אחר — יער צפוף, מסלעה, חורשה או שטח פתוח —
 * שנמשך שני קטעים, כך שימין ושמאל שונים ויש אזורים צפופים ופתוחים. כל פריט נפרד (עם ה-y שלו), כדי שמה שלפני הדמות יצויר מעליה.
 */
const KINDS = ['forest', 'rocks', 'grove', 'open'] as const
type Kind = typeof KINDS[number]
const hash = (a: number, b: number) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
function kindAt(i: number, side: number): Kind {
  const block = Math.floor((i + (side > 0 ? 1 : 0)) / 2)     // אשכול נמשך שני קטעים, והצדדים מתחלפים בזמנים שונים
  const k = KINDS[Math.floor(hash(block, side > 0 ? 11 : 23) * KINDS.length)]
  if (side > 0) return k
  const other = KINDS[Math.floor(hash(Math.floor((i + 1) / 2), 11) * KINDS.length)]
  return k === other ? KINDS[(KINDS.indexOf(k) + 1 + (block % 3)) % KINDS.length] : k
}
export const ROAD_CLEAR = 46

function segmentItems(LP: any, i: number, lessonId: string): Item[] {
  const w = worldOf(lessonId), rand = LP.rng(i * 31 + 7)
  theme(LP, w.theme)
  const b = LP.biome(w.biome), tall = b.decor.filter((d: any) => d.tall), small = b.decor.filter((d: any) => !d.tall)
  const pick = (list: any[]) => list[Math.floor(rand() * list.length)]
  const raw: { x: number; y: number; obj: any }[] = []
  const free = (x: number, y: number, r: number) => Math.abs(x - px((y - TOP) / GAP)) > ROAD_CLEAR + r
  const put = (x: number, y: number, r: number, obj: () => any) => { if (free(x, y, r) && x > -40 && x < W + 40) raw.push({ x, y, obj: obj() }) }
  const tallOne = (x: number, y: number, k = .85) => { if (!tall.length) return; const d = pick(tall); put(x, y, 16 * k, () => d.make({ size: d.size * 70 * k, seed: Math.floor(rand() * 1e5) })) }
  const smallOne = (x: number, y: number, k = 1) => { if (!small.length) return; const d = pick(small); put(x, y, 10, () => d.make({ size: d.size * 75 * k, seed: Math.floor(rand() * 1e5) })) }
  const rockOne = (x: number, y: number, size: number) => put(x, y, size * .4, () => LP.make.rock({ size, h: .8 + rand() * .7, seed: Math.floor(rand() * 1e5), ...(w.biome === 'desert' ? { mat: LP.mat.sandstone } : {}) }))

  const y0 = py(i - .5), y1 = py(i + .5)
  const landmarkSide = i % 4 === 2 ? (px(i) < W / 2 ? 1 : -1) : 0
  for (const side of [-1, 1]) {
    const edge = (y: number) => px((y - TOP) / GAP) + side * ROAD_CLEAR   // קצה הדרך בצד הזה
    const span = (y: number) => side > 0 ? W + 40 - edge(y) : edge(y) + 40
    const at = (y: number, f: number) => edge(y) + side * f * span(y)      // f: 0 = ליד הדרך, 1 = קצה המפה
    if (side === landmarkSide) {
      const [mk, opt] = w.landmark, y = py(i) + 6
      put(at(y, .5), y, 40, () => LP.make[mk]({ size: mk === 'palm' ? 160 : 130, seed: i + 1, ...opt }))
      smallOne(at(y + 40, .25), y + 40); smallOne(at(y - 30, .8), y - 30)
      continue
    }
    const kind = kindAt(i, side)
    if (kind === 'forest') {
      // יער: רשת צפופה עם רעש; הגדולים בחוץ, שיחים בקצה הפנימי
      for (let y = y0 + 10; y < y1; y += 46) for (let f = .14; f < 1.05; f += .26) {
        if (rand() < .22 + (f < .3 ? .3 : 0)) continue          // קצה היער פרוע
        const yy = y + (rand() - .5) * 30, ff = f + (rand() - .5) * .12
        if (ff < .22) smallOne(at(yy, ff), yy); else tallOne(at(yy, ff), yy, .62 + ff * .3 + rand() * .18)
      }
    } else if (kind === 'rocks') {
      // מסלעה: כמה סלעים גדולים מקובצים בחוץ, קטנים סביבם, עץ אחד
      const cy = py(i) + (rand() - .5) * 40, cf = .55 + rand() * .3
      rockOne(at(cy, cf), cy, 120 + rand() * 60)
      rockOne(at(cy - 22, cf + .15), cy - 22, 90 + rand() * 40)
      rockOne(at(cy + 26, cf - .18), cy + 26, 60 + rand() * 30)
      for (let k = 0; k < 4; k++) { const yy = cy + (rand() - .5) * 110; rockOne(at(yy, .15 + rand() * .8), yy, 22 + rand() * 26) }
      tallOne(at(cy - 50, .9), cy - 50)
    } else if (kind === 'grove') {
      // חורשה: 3–4 עצים יחד ופרחים/שיחים סביב
      const cy = py(i) + (rand() - .5) * 50, cf = .35 + rand() * .45
      for (let k = 0; k < 3 + Math.floor(rand() * 2); k++) tallOne(at(cy + (rand() - .5) * 60, cf + (rand() - .5) * .3), cy + (rand() - .5) * 60)
      for (let k = 0; k < 4; k++) { const yy = cy + (rand() - .5) * 120; smallOne(at(yy, .1 + rand() * .85), yy) }
    } else {
      // פתוח: מעט קטנים (שם מסתובבות החיות)
      for (let k = 0; k < 3; k++) { const yy = y0 + rand() * GAP; smallOne(at(yy, .1 + rand() * .8), yy) }
    }
  }
  const out = raw.sort((a, c) => a.y - c.y).map(it => ({ y: it.y, svg: LP.draw(it.obj, LP.camera({ a: TILT, ox: it.x, oy: it.y })) }))
  theme(LP, 'day')
  return out
}

/** איפה חיה גרה בקטע: בצד הפתוח / החורשה, רחוק מהדרך */
export function animalHome(i: number): { x: number; y: number } | null {
  for (const side of [1, -1]) {
    if (i % 4 === 2 && side === (px(i) < W / 2 ? 1 : -1)) continue
    const k = kindAt(i, side)
    const y = py(i) + 30, edge = px(i) + side * ROAD_CLEAR
    const span = side > 0 ? W - edge : edge
    if (span < 110) continue
    if (k === 'forest') return { x: edge + side * 40, y: py(i) + 50 }   // בקצה היער, ליד הדרך
    return { x: edge + side * span * .42, y }
  }
  return null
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

// ---------- חיות שמסתובבות: כל אחת גרה בשטח פתוח ליד קטע בדרך, הולכת הלוך־חזור ונחה ----------
/** גובה על המסך (יחידות svg) לכל סוג; הדמות 46 */
const ANIMAL_H: Record<string, number> = { 'critter:fox': 30, 'critter:bear': 34, 'critter:rabbit': 34, bird: 22, hedgehog: 32, spider: 30, alien: 36 }
const SIDE_ROT = 1.35
function animalObj(LP: any, spec: string, o: any) {
  if (spec.startsWith('critter:')) return LP.make.critter({ kind: spec.slice(8), ...o })
  if (spec === 'hedgehog' || spec === 'alien') return LP.make[spec]({ ...o, rot: o.rot * .7 })
  return LP.make[spec](o)
}
function makeHerd(LP: any, root: SVGGElement | null, steps: number, worldAt: (i: number) => string) {
  type A = { spec: string; theme: string; x: number; y: number; home: number; tx: number; dir: number; rest: number; el: SVGSVGElement; paint: ReturnType<typeof painter>; w: number; h: number; seed: number }
  const herd: A[] = []
  if (root) {
    root.replaceChildren()
    for (let i = Math.max(0, steps - 2); i <= steps + 3; i++) {
      const home = animalHome(i), w = worldOf(worldAt(i))
      if (!home || !w.animals.length || hash(i, 5) < .15) continue
      const spec = w.animals[Math.floor(hash(i, 9) * w.animals.length)]
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      el.setAttribute('overflow', 'visible'); root.appendChild(el)
      theme(LP, w.theme)
      const cam = LP.camera({ a: TILT })
      const bs = [1, -1].map(d => LP.bounds(LP.facets(animalObj(LP, spec, { size: 100, rot: d * SIDE_ROT, seed: i }), cam)))
      theme(LP, 'day')
      const x0 = Math.min(...bs.map(b => b.x)), x1 = Math.max(...bs.map(b => b.x + b.w)), y0 = Math.min(...bs.map(b => b.y)), y1 = Math.max(...bs.map(b => b.y + b.h))
      const half = Math.max(-x0, x1), vh = y1 - y0 + 6
      el.setAttribute('viewBox', `${-half} ${y0 - 3} ${half * 2} ${vh}`)
      const h = ANIMAL_H[spec] ?? 30, wpx = h * half * 2 / vh
      el.setAttribute('width', wpx.toFixed(1)); el.setAttribute('height', h.toFixed(1))
      herd.push({ spec, theme: w.theme, x: home.x, y: home.y, home: home.x, tx: home.x, dir: hash(i, 3) < .5 ? 1 : -1, rest: 0, el, paint: painter(LP, el, TILT), w: wpx, h: h * (vh - 3) / vh, seed: i })
    }
  }
  let frame = 0
  return {
    step(now: number, t: number, dt: number) {
      if (frame++ % 2) return
      for (const a of herd) {
        let walk = false
        if (now > a.rest) {
          const d = a.tx - a.x
          if (Math.abs(d) < 2) { a.rest = now + 1200 + Math.random() * 2600; a.tx = a.home + (Math.random() - .5) * 110 }
          else { a.dir = Math.sign(d); a.x += a.dir * Math.min(Math.abs(d), 16 * dt); walk = true }
        }
        a.el.setAttribute('x', (a.x - a.w / 2).toFixed(1)); a.el.setAttribute('y', (a.y - a.h).toFixed(1))
        theme(LP, a.theme)
        a.paint.all(animalObj(LP, a.spec, { size: 100, seed: a.seed, rot: a.dir * SIDE_ROT, pose: walk ? 'walk' : 'stand', t: walk ? t : t * .25 }))
        theme(LP, 'day')
      }
    },
  }
}

/** תחנה: משטח בצורת אליפסה (נראה כמו אבן שטוחה), עם המספר */
const Node = memo(function Node({ i, state }: { i: number; state: 'done' | 'cur' | 'next' }) {
  const x = px(i), y = py(i)
  const fill = state === 'done' ? '#6cc3a0' : state === 'cur' ? '#9ad8f2' : '#fbf7ea'
  const rim = state === 'done' ? '#3f9a78' : state === 'cur' ? '#5aaed6' : '#ddd3b6'
  return (
    <g className="m-pop" style={{ transformOrigin: `${x}px ${y}px` }}>
      <ellipse cx={x} cy={y + 7} rx={33} ry={14} fill="#000" opacity=".12" />
      <ellipse cx={x} cy={y + 4} rx={30} ry={13} fill={rim} />
      <ellipse cx={x} cy={y} rx={30} ry={13} fill={fill} />
      {state === 'cur' && <ellipse className="m-ring" cx={x} cy={y} rx={38} ry={17} fill="none" stroke="#fff" strokeWidth={3} />}
      {state !== 'cur' && <text x={x} y={y + 5.5} textAnchor="middle" fontSize={15} fontWeight={500} fill={state === 'done' ? '#fff' : '#9a9178'}>{i + 1}</text>}
    </g>
  )
})

/**
 * המפה של הילד: דרך שנבנית קדימה. כל תחנה שייכת לעולם (שיעור) שהיה כשהדמות הגיעה אליה; התחנות שלפניה — לעולם הנוכחי.
 * steps גדל ← הדמות הולכת לתחנה הבאה והמצלמה יורדת איתה; תחנה חדשה צצה מהערפל למטה.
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
  const svgRef = useRef<SVGSVGElement>(null)
  const heroRef = useRef<SVGSVGElement>(null)
  const animalsRef = useRef<SVGGElement>(null)
  const [size, setSize] = useState({ w: 600, h: 450 })

  useLayoutEffect(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth || 600, h: el.clientHeight || 450 }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const H = W * size.h / size.w   // גובה החלון ביחידות svg

  const worldAt = (i: number) => (i < worlds.length && i <= steps ? worlds[i] : lessonId)
  const lo = Math.max(0, steps - BEHIND), hi = steps + AHEAD
  const range = Array.from({ length: hi - lo + 1 }, (_, k) => lo + k)

  // ---- אדמה וקישוטים (נבנים פעם אחת לכל תחנה ועולם) ----
  const cache = useRef(new Map<string, Item[]>())
  const colors = useRef(new Map<string, Colors>())
  const colorOf = (id: string): Colors => {
    if (!LP) return { base: '#d9ecc4', light: '#eaf5dc', dark: '#bcd9a0' }
    let c = colors.current.get(id)
    if (!c) { c = groundOf(LP, id); colors.current.set(id, c) }
    return c
  }
  const itemsOf = (i: number, id: string): Item[] => {
    if (!LP) return []
    const k = i + ':' + id
    let s = cache.current.get(k)
    if (s == null) { s = segmentItems(LP, i, id); cache.current.set(k, s) }
    return s
  }
  // שתי שכבות: מה שמאחורי התחנה של הדמות, ומה שלפניה (מצויר מעל הדמות)
  const layers = useMemo(() => {
    const split = py(steps) + 2
    return range.map(i => {
      const list = itemsOf(i, worldAt(i))
      return { i, id: worldAt(i), back: list.filter(it => it.y <= split).map(it => it.svg).join(''), front: list.filter(it => it.y > split).map(it => it.svg).join('') }
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps -- itemsOf / worldAt נגזרים מאלה
  }, [LP, lo, hi, steps, lessonId, worlds])

  // רצועת אדמה לכל תחנה; במעבר בין עולמות — מעבר צבע רך
  const bands = useMemo(() => {
    const out: { y: number; h: number; fill: string; i: number; id: string }[] = []
    for (let i = Math.max(0, lo - 1); i <= hi + 3; i++) {
      const id = worldAt(i)
      out.push({ i, id, y: i === 0 ? -2000 : py(i - .5), h: i === 0 ? 2000 + py(.5) : GAP + 1, fill: colorOf(id).base })
    }
    return out
  // eslint-disable-next-line react-hooks/exhaustive-deps -- worldAt / colorOf נגזרים מאלה
  }, [LP, lo, hi, steps, lessonId, worlds])

  // הדרך: קו חלק לפי אותה פונקציה שהדמות הולכת עליה
  const road = useMemo(() => {
    const pts: string[] = []
    for (let u = Math.max(-1, lo - 1); u <= hi + .7; u += .05) pts.push(px(u).toFixed(1) + ',' + py(u).toFixed(1))
    return pts.join(' ')
  }, [lo, hi])

  // ---- הדמות והמצלמה: לולאה אחת, בלי רינדור של React בכל פריים ----
  const pos = useRef(steps)          // איפה הדמות עכשיו (u)
  const cam = useRef<number | null>(null)
  const lookRef = useRef(look)
  const cheerRef = useRef(!!cheer)
  const arriveRef = useRef(onArrive)
  useEffect(() => { lookRef.current = look; cheerRef.current = !!cheer; arriveRef.current = onArrive })

  useEffect(() => {
    if (!LP || !heroRef.current || !svgRef.current || paused) return
    const el = heroRef.current, svg = svgRef.current
    const paint = painter(LP, el, TILT)
    const b = LP.bounds(LP.facets(LP.hero({}, { size: 100, pose: 'stand', t: 0 }), LP.camera({ a: TILT })))
    const vb = [b.x - 14, b.y - 16, b.w + 28, b.h + 20]
    el.setAttribute('viewBox', vb.map(n => n.toFixed(1)).join(' '))
    const hw = HERO_H * vb[2] / vb[3]
    el.setAttribute('width', hw.toFixed(1)); el.setAttribute('height', String(HERO_H))
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const herd = makeHerd(LP, animalsRef.current, steps, i => (i < worlds.length && i <= steps ? worlds[i] : lessonId))

    const t0 = performance.now()
    let raf = 0, last = 0, from = pos.current, walkStart = 0, wave = 0
    const target = steps
    if (still && from < target) setTimeout(() => arriveRef.current?.(), 0)
    if (from > target || still) from = target          // איפוס / בלי תנועה: קפיצה
    if (from < target) walkStart = t0 + 350
    const dur = Math.min(4, target - from) * 1300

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
      el.setAttribute('x', (x - hw / 2).toFixed(1)); el.setAttribute('y', (y - HERO_H + 6).toFixed(1))
      // המצלמה: הדמות בשליש העליון (הדרך שלפניה — למטה)
      const goal = y - H * .34
      cam.current = cam.current == null || still ? goal : cam.current + (goal - cam.current) * .12
      svg.setAttribute('viewBox', `0 ${cam.current.toFixed(1)} ${W} ${H.toFixed(1)}`)
      if (now - last > 45) {
        const dt = Math.min(.2, (now - last) / 1000)
        last = now
        paint.all(LP.hero(lookRef.current, { size: 100, pose, t, rot: 0, expression }))
        if (!still) herd.step(now, t, dt * 2)    // החיות מצוירות בכל פריים שני
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- worlds / lessonId: החיות נבנות מחדש עם הצעד
  }, [LP, steps, H, paused])

  const fogY = py(hi) + GAP * .15
  return (
    <div ref={boxRef} className="m-map" aria-label={label}>
      <svg ref={svgRef} viewBox={`0 ${py(steps) - H * .34} ${W} ${H}`} preserveAspectRatio="xMidYMin slice" aria-hidden>
        <defs>
          <linearGradient id="m-fog" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFFEFA" stopOpacity="0" />
            <stop offset=".55" stopColor="#FFFEFA" stopOpacity=".85" />
            <stop offset="1" stopColor="#FFFEFA" stopOpacity="1" />
          </linearGradient>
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

        <polyline points={road} fill="none" stroke="#000" strokeOpacity=".08" strokeWidth={46} strokeLinecap="round" strokeLinejoin="round" transform="translate(0 5)" />
        <polyline points={road} fill="none" stroke="#e8dcb8" strokeWidth={42} strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={road} fill="none" stroke="#fff6dc" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={road} fill="none" stroke="#e9dcb4" strokeWidth={3} strokeDasharray="10 14" strokeLinecap="round" />

        {range.map(i => <Node key={i} i={i} state={i < steps ? 'done' : i === steps ? 'cur' : 'next'} />)}
        {layers.map(l => <g key={'b' + l.i + l.id} className={l.i === hi ? 'm-pop' : undefined} style={{ transformOrigin: `${W / 2}px ${py(l.i)}px` }} dangerouslySetInnerHTML={{ __html: l.back }} />)}
        <g ref={animalsRef} />
        <svg ref={heroRef} overflow="visible" />
        {layers.map(l => l.front && <g key={'f' + l.i + l.id} className={l.i === hi ? 'm-pop' : undefined} style={{ transformOrigin: `${W / 2}px ${py(l.i)}px` }} dangerouslySetInnerHTML={{ __html: l.front }} />)}
        {onStart && (
          <g className="m-hit" role="button" tabIndex={0} aria-label={startLabel} onClick={onStart}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onStart() } }}>
            <ellipse cx={px(steps)} cy={py(steps) - 16} rx={44} ry={42} fill="transparent" />
          </g>
        )}
        {onNext && (
          <g className="m-hit" role="button" tabIndex={0} onClick={onNext}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNext() } }}>
            <ellipse cx={px(steps + 1)} cy={py(steps + 1)} rx={40} ry={24} fill="transparent" />
          </g>
        )}
        {hand && onStart && (
          <g className="m-hand" transform={`translate(${px(steps) + 10} ${py(steps) + 8})`} aria-hidden>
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
        <rect x={-10} y={fogY} width={W + 20} height={GAP * 2.2} fill="url(#m-fog)" />
        <rect x={-10} y={fogY + GAP * 2.2 - 1} width={W + 20} height={4000} fill="#FFFEFA" />
      </svg>
    </div>
  )
}
