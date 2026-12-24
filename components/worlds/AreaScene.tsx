'use client'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Look } from '@/lib/shop/config'
import { BOSS_SIZE, LEVELS, WORLD_UI, hasDuel, MAX_STARS, type Answer, type Area, type Best, type Level, type Station } from '@/lib/worlds/content'
import { guardAt, layout, meetAt, route, signAt, walk, type Barrier, type P } from '@/lib/worlds/field'
import { useArt } from '@/components/course/LowPoly'
import { TILT } from '@/components/course/mapBuildings'
import { PORTAL, footstep } from '@/components/course/mapArt'
import { CoinPill } from '@/components/course/Shop'
import Hero from '@/components/course/Hero'
import PracticeStage from '@/components/course/PracticeStage'
import { PRACTICE_ASSETS, prefetch } from '@/lib/course/practice'
import { fill } from '@/lib/course/content'
import { shareLook } from '@/lib/shop/client'
import { duelCoins } from '@/lib/shop/config'
import { Coins } from './Coins'
import MeetCard from './MeetCard'
import StarRow from './StarRow'
import { BELOW, depth, frameOf, groundTile, scaleOf, scenery, thingEl, woodVars } from './areaArt'
import './area.css'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

const HERO_H = 104      // גובה הילד ביחידות העולם
const SPEED = 235       // יחידות בשנייה
const WALK_T = 1.15     // קצב הרגליים ביחס לזמן
const WALK_CYCLE = 1 / 1.3   // אורך מחזור הליכה בספרייה (LP.poses.walk): הפריימים חוזרים ונשמרים
const TILE = 640        // רוחב פרוסה של הקרקע
const SCREEN = 340      // יחידות: מחשב רואה 3.6 כאלה לרוחב, וטלפון 1.5
const NEAR = 160        // מכאן השלט המלא מופיע והבוסים מסתכלים על הילד
const KEYS: Record<string, P> = { ArrowRight: { x: 1, y: 0 }, ArrowLeft: { x: -1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } }

/** בוס אחד באחד המעברים */
type Boss = { id: string; level: Level }
const keyOf = (b: Boss) => `${b.id}:${b.level}`

type Goal = { path: P[]; then?: () => void }

/**
 * אזור: מטיילים ימינה. כל מעבר סגור בשלושה בוסים בשלושה גדלים, והילד בוחר מול מי להילחם. קרב אחד פותח אותו. החישוב (מה חוסם, איך מגיעים) ב-lib/worlds/field.ts.
 * React בונה את האלמנטים; לולאה אחת מזיזה אותם ב-transform, בלי רינדור בכל פריים.
 */
export default function AreaScene({ area, stations, turn, biome, childId, look, coins, best, played, onPlayed, onExit }: {
  area: Area
  stations: Station[]
  /** מספר האזור בכיתה: קובע באיזה מחסום מתחילים */
  turn: number
  biome: string
  childId: string
  look: Look
  coins: number
  best: Best
  /** התחנות ששיחקו בהן פעם אחת: המעבר פתוח */
  played: string[]
  /** answers = קרב שלם שנגמר. בלעדיו: תחנה שאין לה עדיין שאלות, והמעבר נפתח. מחזיר כמה מטבעות נוספו */
  onPlayed: (stationId: string, level: Level, answers?: Answer[]) => Promise<number>
  onExit: () => void
}) {
  const LP = useArt()
  const box = useRef<HTMLDivElement>(null), world = useRef<HTMLDivElement>(null), ground = useRef<HTMLDivElement>(null), things = useRef<HTMLDivElement>(null)
  const heroEl = useRef<HTMLDivElement>(null), mark = useRef<HTMLDivElement>(null)
  const guards = useRef(new Map<string, HTMLButtonElement>())
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const [near, setNear] = useState<string | null>(null)
  const [meeting, setMeeting] = useState<Boss | null>(null)
  /** הקרב הפתוח. הוא מכסה את האזור, והאזור נשאר מתחתיו ועומד: כך חוזרים בדיוק לאותו מקום */
  const [duel, setDuel] = useState<Boss & { src: string } | null>(null)
  const fought = useRef(false)
  /** נגיעה לפני שהסצנה מוכנה: מחכה לפריים הראשון */
  const early = useRef<{ x: number; y: number } | null>(null)

  useLayoutEffect(() => {
    const el = box.current!
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const view = useMemo(() => {
    if (!size?.w || !size.h) return null
    const n = 1.5 + 2.1 * Math.min(1, Math.max(0, (size.w - 360) / 740))
    const scale = Math.min(size.w / (n * SCREEN), size.h / 540), H = size.h / scale
    const top = Math.max(200, Math.min(290, H * .36))
    return { scale, H, VW: size.w / scale, field: layout(area.stations, top, H - 44, turn) }
  }, [size, area, turn])

  const live = useRef({ played, meeting, duel, onExit, look })
  useLayoutEffect(() => { live.current = { played, meeting, duel, onExit, look } })
  useEffect(() => { shareLook(childId, look) }, [childId, look])
  /** המקום של הילד נשמר כשגודל החלון משתנה (y ביחס לרצועה) */
  const kept = useRef<{ x: number; k: number } | null>(null)
  const act = useRef<{ go: (boss: Boss) => void; portal: () => void; cheer: () => void } | null>(null)

  // ---- הנוף ----
  useEffect(() => {
    const host = things.current, land = ground.current
    if (!LP || !view || !host || !land) return
    const { scale, H, VW, field } = view, k = scale * Math.min(size!.w < 700 ? 1.5 : 2, window.devicePixelRatio || 1)
    const s = scenery(LP, field, H, biome, k, turn + 1)
    land.style.background = s.colors.base
    host.replaceChildren(...s.live.map(t => thingEl(t, scale)))
    land.replaceChildren()
    // קודם הפרוסות שמול הילד, והשאר אחת בכל פעם
    const from = kept.current?.x ?? startX(field.barriers, live.current.played)
    const tiles = Array.from({ length: Math.ceil(field.length / TILE) }, (_, i) => i).sort((a, b) => Math.abs((a + .5) * TILE - from) - Math.abs((b + .5) * TILE - from))
    let timer = 0
    const paint = () => {
      const i = tiles.shift()
      if (i == null) return
      const cv = groundTile(s, i * TILE, 0, TILE, H + BELOW, k)
      cv.style.cssText = `position:absolute;top:0;left:${i * TILE * scale}px;width:${TILE * scale + .5}px;height:${(H + BELOW) * scale}px`
      land.appendChild(cv)
      if (Math.abs((i + .5) * TILE - from) < (VW + TILE) / 2 + TILE) paint(); else timer = window.setTimeout(paint, 60)
    }
    paint()
    return () => {
      clearTimeout(timer)
      for (const cv of [...land.querySelectorAll('canvas'), ...host.querySelectorAll('canvas')]) cv.width = cv.height = 0
    }
  }, [LP, view, size, biome, turn])

  // ---- הדמויות, התנועה והמצלמה ----
  useEffect(() => {
    const el = heroEl.current, stage = box.current, layer = world.current
    if (!LP || !view || !el || !stage || !layer) return
    const { scale: sc, H, VW, field } = view
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const heroUnit = scaleOf(LP, p => LP.hero({}, { size: 100, ...p }), HERO_H)
    let open = new Set(live.current.played), openOf = live.current.played
    const at = (el: HTMLElement, p: P, lift = 0) => {
      // מי שלמטה קרוב יותר, וקצת גדול יותר
      const z = .9 + .2 * (p.y - field.top) / (field.bottom - field.top)
      el.style.transform = `translate3d(${(p.x * sc).toFixed(1)}px,${((p.y - lift) * sc).toFixed(1)}px,0) scale(${z.toFixed(3)})`
      el.style.zIndex = String(depth(p.y))
    }
    /** הגשר מוגבה מעט */
    const liftAt = (p: P) => { const b = field.barriers.find(b => b.kind === 'river' && Math.abs(b.x - p.x) < 60 && Math.abs(b.gap - p.y) < 50); return b ? Math.min(1, (64 - Math.abs(b.x - p.x)) / 14) * 9 : 0 }
    const mount = (host: HTMLElement, make: (p: any) => any, unit: number, input: () => any, mind: any) => {
      const f = frameOf(LP, make({ pose: 'stand', t: 0, rot: 0 }), unit)
      const css = `left:${f.left * sc}px;top:${f.top * sc}px;width:${f.w * sc}px;height:${f.h * sc}px`
      const shadow = host.querySelector<SVGSVGElement>('.a-shadow')!, body = host.querySelector<HTMLElement>('.a-body')!
      shadow.setAttribute('viewBox', f.vb.join(' ')); shadow.innerHTML = f.shadow; shadow.style.cssText = css; body.style.cssText = css
      host.style.setProperty('--top', `${(f.top * sc).toFixed(1)}px`)
      return () => LP.perform(body, { vb: f.vb, a: TILT, fps: 22, cache: 240, make, input, mind }) as () => void
    }

    // ---- הילד ----
    const first = field.barriers.find(b => !open.has(b.id)) ?? null
    const pos: P = kept.current
      ? { x: kept.current.x, y: field.top + (field.bottom - field.top) * kept.current.k }
      : { x: startX(field.barriers, live.current.played), y: (first ?? field.barriers[0]).gap }
    let walking = false, face = .5, cheerUntil = 0, goal: Goal | null = null, held: { x: number; y: number } | null = null
    const mind = LP.mind({})
    const q = (n: number, s: number) => Math.round(n / s) * s
    const startHero = mount(el, p => LP.hero(live.current.look, { size: 100, ...p }), heroUnit, () => ({ idle: !live.current.meeting }), (now: number, inp: any) => {
      const cheer = now < cheerUntil, p = mind(now, { ...inp, pose: cheer ? 'cheer' : undefined, rot: Math.max(-.6, Math.min(.6, face)) })
      if (walking) return { ...p, pose: 'walk', expression: 'happy', rot: q(face, .25), t: (now / 1000 * WALK_T) % WALK_CYCLE }
      return { ...p, rot: q(p.rot, .1) }
    })
    let stopHero: (() => void) | null = startHero()

    // ---- הבוסים: חיים רק כשהם על המסך ----
    const people = field.barriers.flatMap(b => LEVELS.map(level => {
      const el = guards.current.get(keyOf({ id: b.id, level }))!, station = stations.find(s => s.id === b.id)!
      const g = { b, level, el, p: guardAt(field, b, open.has(b.id), level), waveUntil: 0, talkUntil: 0, moving: false, stop: null as null | (() => void), start: () => () => {} }
      const input = () => {
        const dx = pos.x - g.p.x, dy = pos.y - g.p.y, close = Math.hypot(dx, dy) < NEAR * 1.5, now = performance.now()
        return {
          look: close ? [Math.max(-1, Math.min(1, dx / 90)), Math.max(-.6, Math.min(.6, dy / 160))] : null, idle: !live.current.meeting,
          pose: g.moving ? 'walk' : now < g.waveUntil ? 'wave' : undefined, talking: now < g.talkUntil, rot: g.moving ? -.75 : dx < 0 ? -.35 : .35,
        }
      }
      const make = (p: any) => LP.character(station.character, p)
      g.start = mount(el, make, scaleOf(LP, make, HERO_H * BOSS_SIZE[level]), input, LP.mind({}))
      g.start()()       // פריים ראשון, גם למי שמחוץ למסך
      at(el, g.p, liftAt(g.p))
      return g
    }))
    const wave = (id: string, ms: number) => { const now = performance.now(); for (const g of people) if (g.b.id === id) g.waveUntil = now + ms }

    // ---- לאן הולכים ----
    const meet = (boss: Boss) => {
      const g = people.find(g => g.b.id === boss.id && g.level === boss.level)!
      face = g.p.x > pos.x ? .8 : -.8
      g.talkUntil = performance.now() + 2600
      setMeeting(boss)
    }
    const goTo = (to: P, then?: () => void) => {
      const r = route(field, open, pos, to)
      // מחסום סגור בדרך: הולכים עד הבוסים, והם מנופפים
      goal = { path: r.path, then: r.blocked ? () => wave(r.blocked!.id, 1700) : then }
    }
    const goMeet = (boss: Boss) => {
      const b = field.barriers.find(b => b.id === boss.id)!, r = route(field, open, pos, meetAt(field, b, open.has(b.id), boss.level))
      if (r.blocked && r.blocked !== b) goTo({ x: b.x, y: b.gap })
      else goal = { path: r.path, then: () => meet(boss) }
    }
    act.current = { go: boss => { setMeeting(null); goMeet(boss) }, portal: () => { setMeeting(null); goTo(field.portal) }, cheer: () => { cheerUntil = performance.now() + 1500 } }

    const down = new Set<string>()
    const onKey = (e: KeyboardEvent) => {
      if (!KEYS[e.key] || live.current.duel) return
      if (e.type === 'keyup') { down.delete(e.key); return }
      if (e.ctrlKey || e.altKey || e.metaKey) return
      e.preventDefault(); down.add(e.key); goal = null; held = null
      if (live.current.meeting) setMeeting(null)
    }
    const drop = () => { down.clear(); held = null }
    const isUi = (t: EventTarget | null) => !!(t as HTMLElement).closest('button,.a-meet')
    const onDown = (e: PointerEvent) => {
      if (isUi(e.target) || e.button) return
      if (live.current.meeting) setMeeting(null)
      stage.setPointerCapture(e.pointerId)
      held = { x: e.clientX, y: e.clientY }
      const p = aim(), m = mark.current
      goTo(p)
      if (m) { m.style.left = p.x * sc + 'px'; m.style.top = p.y * sc + 'px'; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on') }
    }
    const onMove = (e: PointerEvent) => { if (held) held = { x: e.clientX, y: e.clientY } }
    const onUp = () => { held = null }
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey); window.addEventListener('blur', drop)
    stage.addEventListener('pointerdown', onDown); stage.addEventListener('pointermove', onMove)
    stage.addEventListener('pointerup', onUp); stage.addEventListener('pointercancel', onUp)

    // ---- המצלמה ----
    const clampCam = (x: number) => Math.max(0, Math.min(field.length - VW, x - VW / 2))
    /** מעבר סגור לפנינו: במסך צר המצלמה מקדימה את הילד, כדי שיראו את שלושת הבוסים */
    const ahead = (x: number) => {
      const b = field.barriers.find(b => !open.has(b.id) && b.x > x)
      if (!b) return x
      const near = Math.min(1, Math.max(0, (420 - (b.x - x)) / 140))
      return x + near * Math.max(0, Math.min(b.x + 62 - VW / 2, x + VW / 2 - 44) - x)
    }
    let camX = clampCam(ahead(pos.x)), camY = 0
    const aim = (): P => { const r = stage.getBoundingClientRect(); return { x: (held!.x - r.left) / sc + camX, y: (held!.y - r.top) / sc + camY } }

    let raf = 0, last = performance.now(), heldAt = last, stepN = 0, nearNow: string | null = null, left = false
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      // בזמן קרב הכול עומד: המכשיר עובד רק על הקרב
      if (live.current.duel) {
        stopHero?.(); stopHero = null; last = now; drop()
        for (const g of people) { g.stop?.(); g.stop = null }
        return
      }
      stopHero ??= startHero()
      const dt = Math.min(.12, (now - last) / 1000); last = now
      if (live.current.played !== openOf) { openOf = live.current.played; open = new Set(openOf) }

      // הילד: חצים, או הדרך אל הנקודה שנבחרה. אצבע שנשארת על המסך מובילה אותו
      const arrows = { x: 0, y: 0 }
      for (const key of down) { arrows.x += KEYS[key].x; arrows.y += KEYS[key].y }
      if (held && now - heldAt > 120 && !goal?.then) { heldAt = now; const p = aim(); if (Math.hypot(p.x - pos.x, p.y - pos.y) > 24) goTo(p) }
      let dir = arrows, stepLen = SPEED * dt
      if (!arrows.x && !arrows.y && goal) {
        while (goal.path.length && Math.hypot(goal.path[0].x - pos.x, goal.path[0].y - pos.y) < 1) goal.path.shift()
        const to = goal.path[0]
        if (to) { dir = { x: to.x - pos.x, y: to.y - pos.y }; stepLen = Math.min(stepLen, Math.hypot(dir.x, dir.y)) }
        else { const done = goal.then; goal = null; done?.() }
      }
      const len = Math.hypot(dir.x, dir.y)
      walking = false
      if (len) {
        const p = walk(field, open, pos, dir.x / len * stepLen, dir.y / len * stepLen), moved = Math.hypot(p.x - pos.x, p.y - pos.y)
        walking = moved > stepLen * .2
        if (walking) {
          face = facing(p.x - pos.x, p.y - pos.y); pos.x = p.x; pos.y = p.y; cheerUntil = 0
          const n = Math.floor(now / 1000 * WALK_T / WALK_CYCLE * 2)
          if (n !== stepN) { stepN = n; footstep(n) }
        } else {
          goal = null
          const g = people.find(g => !open.has(g.b.id) && dir.x > 0 && g.b.x > pos.x && g.b.x - pos.x < 260)   // נתקעו במחסום סגור עם החצים
          if (g && now > g.waveUntil + 800) wave(g.b.id, 1700)
        }
      }
      kept.current = { x: pos.x, k: (pos.y - field.top) / (field.bottom - field.top) }
      at(el, pos, liftAt(pos))
      if (!left && Math.hypot(pos.x - field.portal.x, (pos.y - field.portal.y) * 1.6) < 34) { left = true; live.current.onExit(); return }

      // המצלמה. כשהחלון של הדמות מכסה את התחתית, העולם עולה
      const card = live.current.meeting ? stage.querySelector<HTMLElement>('.a-meet') : null
      const low = card && Math.max(pos.y, ...people.filter(g => g.b.id === live.current.meeting!.id).map(g => g.p.y))
      const wantY = card ? Math.max(0, Math.min(BELOW, low! + 26 - (H - (card.offsetHeight + 24) / sc))) : 0, ease = still ? 1 : 1 - Math.exp(-dt * 7)
      // מעבר במקלדת בין הדמויות: המצלמה מראה את מי שבפוקוס, עד שהילד הולך
      const focus = !len && layer.contains(document.activeElement) && document.activeElement!.matches(':focus-visible') ? document.activeElement : null
      const camAt = focus ? people.find(g => g.el === focus)?.p.x ?? field.portal.x : ahead(pos.x)
      camX += (clampCam(camAt) - camX) * ease; camY += (wantY - camY) * ease
      layer.style.transform = `translate3d(${(-camX * sc).toFixed(2)}px,${(-camY * sc).toFixed(2)}px,0)`

      // הדמויות
      let best = NEAR, id: string | null = null
      for (const g of people) {
        const to = guardAt(field, g.b, open.has(g.b.id), g.level), dx = to.x - g.p.x, dy = to.y - g.p.y, d = Math.hypot(dx, dy)
        g.moving = d > .5
        if (g.moving) { const m = still ? d : Math.min(d, SPEED * .5 * dt); g.p = { x: g.p.x + dx / d * m, y: g.p.y + dy / d * m }; at(g.el, g.p, liftAt(g.p)) }
        const seen = Math.abs(g.p.x - camX - VW / 2) < VW / 2 + 90
        if (seen && !g.stop) g.stop = g.start()
        else if (!seen && g.stop) { g.stop(); g.stop = null }
        const far = Math.hypot(g.p.x - pos.x, g.p.y - pos.y)
        if (far < best) { best = far; id = g.b.id }
      }
      if (id !== nearNow) { nearNow = id; setNear(id) }
      if (early.current) {
        const { x, y } = early.current, hit = document.elementFromPoint(x, y)?.closest<HTMLElement>('.a-guard,.a-portal')
        early.current = null
        if (hit) hit.click()
        else { held = { x, y }; goTo(aim()); held = null }
      }
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf); stopHero?.(); people.forEach(g => g.stop?.()); act.current = null
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); window.removeEventListener('blur', drop)
      stage.removeEventListener('pointerdown', onDown); stage.removeEventListener('pointermove', onMove)
      stage.removeEventListener('pointerup', onUp); stage.removeEventListener('pointercancel', onUp)
    }
  }, [LP, view, stations])

  const close = useCallback(() => {
    setMeeting(null)
    if (meeting) guards.current.get(keyOf(meeting))?.focus({ preventScroll: true })
  }, [meeting])

  // הקרב הוא צעד בהיסטוריה של הדפדפן, ולכן ״חזרה״ של הטלפון סוגרת אותו ולא את האזור. כל יציאה עוברת כאן
  const duelSrc = (s: Station, level: Level) => `/practices/wordduel.html?${new URLSearchParams({ childId, topicId: s.id, foe: s.character, level: String(level), coins: String(duelCoins(level)), courseStage: '3' })}`
  const startDuel = (boss: Boss, src: string) => { fought.current = false; window.history.pushState(null, ''); setMeeting(null); setDuel({ ...boss, src }) }
  const leaveDuel = () => window.history.back()
  useEffect(() => {
    if (!duel) return
    const onPop = () => {
      setDuel(null)
      if (fought.current) act.current?.cheer()
      guards.current.get(keyOf(duel))?.focus({ preventScroll: true })
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [duel])
  const met = meeting ? stations.find(s => s.id === meeting.id) : null
  const ahead = met && hasDuel(met) ? duelSrc(met, meeting!.level) : null
  useEffect(() => { if (ahead) prefetch([ahead, ...PRACTICE_ASSETS]) }, [ahead])

  return (
    <div className="ui-lp a-screen">
      <header className="a-bar">
        <button type="button" className="press a-back" aria-label={WORLD_UI.back} title={WORLD_UI.back} onClick={onExit}>
          <svg viewBox="0 0 24 24" aria-hidden><path d="M9 5l7 7-7 7" /></svg>
        </button>
        <h1 className="a-title">{area.name}</h1>
        <Hero look={look} className="a-hero" />
        <CoinPill coins={coins} />
      </header>
      <div className="a-stage" ref={box} dir="ltr" onPointerDown={e => { if (!act.current) early.current = { x: e.clientX, y: e.clientY } }}>
        <div className="a-world" ref={world} style={woodVars(LP)}>
          <div ref={ground} className="a-ground" style={view ? { width: view.field.length * view.scale, height: (view.H + BELOW) * view.scale } : undefined} aria-hidden />
          <div ref={mark} className="a-mark" aria-hidden />
          <div className="a-live">
            <div ref={things} aria-hidden />
            {view && LP && stations.map((s, i) => {
              const at = signAt(view.field.barriers[i], played.includes(s.id))
              return (
                <div key={s.id} className="a-post" aria-hidden data-near={near === s.id || undefined} data-open={played.includes(s.id) || undefined} style={{ left: at.x * view.scale, top: at.y * view.scale, zIndex: depth(at.y) }}>
                  <span className="w-board a-sign" dir="rtl"><span className="a-no">{i + 1}</span><span className="a-name">{s.name}</span>
                    {played.includes(s.id) && <i><svg viewBox="0 0 20 20" aria-hidden><path d="M5.5 10.3l3 3 6-6.3" /></svg></i>}</span>
                </div>
              )
            })}
            {LP && stations.flatMap(s => LEVELS.map(level => {
              const boss = { id: s.id, level }, key = keyOf(boss), stars = best[s.id]?.[level - 1]
              return (
                <button key={key} type="button" className="a-guard" data-on={meeting && keyOf(meeting) === key || undefined}
                  ref={el => { if (el) guards.current.set(key, el); else guards.current.delete(key) }}
                  aria-label={[s.name, WORLD_UI.bosses[level - 1], hasDuel(s) && fill(WORLD_UI.coins, { n: duelCoins(level) }), stars && fill(WORLD_UI.stars, { n: stars, max: MAX_STARS }), played.includes(s.id) && WORLD_UI.played].filter(Boolean).join(', ')}
                  onClick={() => act.current?.go(boss)}>
                  <svg className="a-shadow" aria-hidden />
                  <span className="a-body" data-lp="" />
                  {hasDuel(s) && <span className="a-tag" dir="ltr">
                    <span className="a-pay"><Coins n={level} /><b>{duelCoins(level)}</b></span>
                    {!!stars && <StarRow n={stars} />}
                  </span>}
                </button>
              )
            }))}
            {view && LP && (
              <button type="button" className="a-portal" aria-label={WORLD_UI.portal} onClick={() => act.current?.portal()}
                style={{ left: view.field.portal.x * view.scale, top: view.field.portal.y * view.scale, width: 92 * view.scale, zIndex: depth(view.field.portal.y) }}>{PORTAL}</button>
            )}
            <div ref={heroEl} className="a-kid" aria-hidden><svg className="a-shadow" /><div className="a-body" data-lp="" /></div>
          </div>
        </div>
        {met && <MeetCard key={keyOf(meeting!)} station={met} level={meeting!.level} stars={best[met.id]?.[meeting!.level - 1] ?? 0} onClose={close} onDuel={() => startDuel(meeting!, ahead!)}
          onPass={() => { setMeeting(null); onPlayed(met.id, meeting!.level); act.current?.cheer() }} />}
      </div>
      {duel && <PracticeStage key={duel.src} src={duel.src} full autoPlay bg="#DFF3FF" enlargeLabel={fill(WORLD_UI.duelOf, { name: stations.find(s => s.id === duel.id)!.name })} startLabel={WORLD_UI.duel}
        onComplete={(_passed, r) => { fought.current = true; return onPlayed(duel.id, duel.level, r?.asked) }} onNext={leaveDuel} onExit={leaveDuel} />}
    </div>
  )
}

/** מתחילים לפני המעבר הראשון שעוד סגור; כשכולם פתוחים, בתחילת האזור */
const startX = (barriers: Barrier[], played: string[]) => Math.max(70, (barriers.find(b => !played.includes(b.id)) ?? barriers[0]).x - 290)

/** הזווית של הדמות לכיוון ההליכה. הצידה עד 1.2 (מעבר לזה הפנים נעלמות), ולמעלה עם הגב אלינו */
function facing(dx: number, dy: number) {
  const a = Math.atan2(dx, dy / Math.sin(TILT)), n = Math.abs(a)
  return Math.abs(dy) < Math.abs(dx) * .45 ? Math.sign(dx) * 1.2 : n > 1.2 && dy > 0 ? Math.sign(a) * 1.2 : a
}
