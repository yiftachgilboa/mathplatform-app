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
const HERO_H = 92      // גובה הדמות במפה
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

/** הקישוטים של תחנה אחת: עצים / סלעים מהביומה של העולם, ובכל תחנה רביעית המבנה של העולם. markup מוכן (svg). */
function nodeArt(LP: any, i: number, lessonId: string): string {
  const w = worldOf(lessonId), rand = LP.rng(i * 31 + 7)
  theme(LP, w.theme)
  const b = LP.biome(w.biome), tall = b.decor.filter((d: any) => d.tall), small = b.decor.filter((d: any) => !d.tall)
  const pick = (list: any[]) => list[Math.floor(rand() * list.length)]
  const items: { x: number; y: number; obj: any }[] = []
  const side = px(i) < W / 2 ? 1 : -1           // הצד הפנוי (רחוק מהדרך)
  const y0 = py(i)
  if (i % 4 === 2) {
    const [mk, opt] = w.landmark
    items.push({ x: W / 2 + side * (205 + rand() * 30), y: y0 + 10, obj: LP.make[mk]({ size: mk === 'palm' ? 150 : 120, seed: i + 1, ...opt }) })
  } else if (tall.length) {
    const d = pick(tall)
    items.push({ x: W / 2 + side * (190 + rand() * 60), y: y0 + (rand() - .5) * 40, obj: d.make({ size: d.size * 52, seed: i * 3 + 1 }) })
  }
  if (tall.length) {   // עוד אחד בקצה השני, חצי מחוץ למפה (עומק)
    const d = pick(tall)
    items.push({ x: W / 2 - side * (255 + rand() * 30), y: y0 + GAP * .5, obj: d.make({ size: d.size * 58, seed: i * 3 + 2 }) })
  }
  for (let k = 0; k < 2; k++) {   // קטנים ליד הדרך, באמצע בין התחנות
    if (!small.length) break
    const u = i + .5, d = pick(small), s = k === 0 ? 1 : -1
    items.push({ x: px(u) + s * (78 + rand() * 30), y: py(u) + (rand() - .5) * 30, obj: d.make({ size: d.size * 55, seed: i * 7 + k }) })
  }
  items.sort((a, c) => a.y - c.y)
  const svg = items.map(it => LP.draw(it.obj, LP.camera({ a: TILT, ox: it.x, oy: it.y }))).join('')
  theme(LP, 'day')
  return svg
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

/** תחנה: משטח בצורת אליפסה (נראה כמו אבן שטוחה), עם המספר */
const Node = memo(function Node({ i, state }: { i: number; state: 'done' | 'cur' | 'next' }) {
  const x = px(i), y = py(i)
  const fill = state === 'done' ? '#6cc3a0' : state === 'cur' ? '#9ad8f2' : '#fbf7ea'
  const rim = state === 'done' ? '#3f9a78' : state === 'cur' ? '#5aaed6' : '#ddd3b6'
  return (
    <g className="m-pop" style={{ transformOrigin: `${x}px ${y}px` }}>
      <ellipse cx={x} cy={y + 9} rx={46} ry={19} fill="#000" opacity=".12" />
      <ellipse cx={x} cy={y + 5} rx={42} ry={18} fill={rim} />
      <ellipse cx={x} cy={y} rx={42} ry={18} fill={fill} />
      {state === 'cur' && <ellipse className="m-ring" cx={x} cy={y} rx={52} ry={23} fill="none" stroke="#fff" strokeWidth={4} />}
      {state !== 'cur' && <text x={x} y={y + 7} textAnchor="middle" fontSize={20} fontWeight={500} fill={state === 'done' ? '#fff' : '#9a9178'}>{i + 1}</text>}
    </g>
  )
})

/**
 * המפה של הילד: דרך שנבנית קדימה. כל תחנה שייכת לעולם (שיעור) שהיה כשהדמות הגיעה אליה; התחנות שלפניה — לעולם הנוכחי.
 * steps גדל ← הדמות הולכת לתחנה הבאה והמצלמה יורדת איתה; תחנה חדשה צצה מהערפל למטה.
 */
export default function WorldMap({ steps, worlds, lessonId, look, cheer, label, paused = false, startLabel, onStart, hand = false, onArrive }: {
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
}) {
  const LP = useArt()
  const boxRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const heroRef = useRef<SVGSVGElement>(null)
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
  const cache = useRef(new Map<string, string>())
  const colors = useRef(new Map<string, Colors>())
  const colorOf = (id: string): Colors => {
    if (!LP) return { base: '#d9ecc4', light: '#eaf5dc', dark: '#bcd9a0' }
    let c = colors.current.get(id)
    if (!c) { c = groundOf(LP, id); colors.current.set(id, c) }
    return c
  }
  const artOf = (i: number, id: string) => {
    if (!LP) return ''
    const k = i + ':' + id
    let s = cache.current.get(k)
    if (s == null) { s = nodeArt(LP, i, id); cache.current.set(k, s) }
    return s
  }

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
      if (now - last > 45) { last = now; paint.all(LP.hero(lookRef.current, { size: 100, pose, t, rot: 0, expression })) }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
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

        <polyline points={road} fill="none" stroke="#000" strokeOpacity=".08" strokeWidth={58} strokeLinecap="round" strokeLinejoin="round" transform="translate(0 6)" />
        <polyline points={road} fill="none" stroke="#e8dcb8" strokeWidth={54} strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={road} fill="none" stroke="#fff6dc" strokeWidth={44} strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={road} fill="none" stroke="#e9dcb4" strokeWidth={3} strokeDasharray="10 14" strokeLinecap="round" />

        {range.map(i => <Node key={i} i={i} state={i < steps ? 'done' : i === steps ? 'cur' : 'next'} />)}
        {LP && range.map(i => (
          <g key={'d' + i + worldAt(i)} className="m-pop" style={{ transformOrigin: `${W / 2}px ${py(i)}px` }} dangerouslySetInnerHTML={{ __html: artOf(i, worldAt(i)) }} />
        ))}

        <svg ref={heroRef} overflow="visible" />
        {onStart && (
          <g className="m-hit" role="button" tabIndex={0} aria-label={startLabel} onClick={onStart}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onStart() } }}>
            <ellipse cx={px(steps)} cy={py(steps) - 34} rx={62} ry={66} fill="transparent" />
          </g>
        )}
        {hand && onStart && (
          <g className="m-hand" transform={`translate(${px(steps) + 18} ${py(steps) + 14})`} aria-hidden>
            <g className="m-hand-bob">
              <g transform="scale(1.25) translate(-14 0)">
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
