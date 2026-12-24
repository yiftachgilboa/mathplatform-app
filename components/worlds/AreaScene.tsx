'use client'
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Look } from '@/lib/shop/config'
import { LEVELS, WORLD_UI, hasDuel, topStars, type Answer, type Area, type Best, type Level, type Station } from '@/lib/worlds/content'
import type { Place } from '@/lib/worlds/places'
import { STEP, guardAt, layout, meetAt, route, settle, walk, type Barrier, type P } from '@/lib/worlds/field'
import { useArt } from '@/components/course/LowPoly'
import { TILT } from '@/components/course/mapBuildings'
import { footstep } from '@/components/course/mapArt'
import PracticeStage, { EnlargeIcon, ShrinkIcon } from '@/components/course/PracticeStage'
import { PRACTICE_ASSETS, prefetch } from '@/lib/course/practice'
import { fill } from '@/lib/course/content'
import { duelCoins } from '@/lib/shop/config'
import MeetCard from './MeetCard'
import StarRow from './StarRow'
import { BELOW, depth, frameOf, groundTile, heroScale, scenery, thingEl } from './areaArt'
import { postVars } from './placeArt'
import Vortex from './Vortex'
import './area.css'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

const HERO_H = 104      // גובה הילד ביחידות העולם
const SPEED = 235       // יחידות בשנייה
const WALK_T = 1.15     // קצב הרגליים ביחס לזמן
const WALK_CYCLE = 1 / 1.3   // אורך מחזור הליכה בספרייה (LP.poses.walk): הפריימים חוזרים ונשמרים
const TILE = 640        // רוחב פרוסה של הקרקע
const NEAR = 150        // מכאן השלט המלא מופיע והדמות מסתכלת על הילד
const KEYS: Record<string, P> = { ArrowRight: { x: 1, y: 0 }, ArrowLeft: { x: -1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } }

type Goal = { path: P[]; then?: () => void }
/** הכרטיס שליד האזור קופץ לשיעור */
export type AreaHandle = { jump: (id: string) => void }

/**
 * אזור: מטיילים ימינה בין דמויות, ועוברים רק דרכן. החישוב (מה חוסם, איך מגיעים) ב-lib/worlds/field.ts.
 * עומד בתוך השלב של WorldScreen, במקום המפה. במסך מלא הוא מכסה את הכרטיסים.
 * React בונה את האלמנטים; לולאה אחת מזיזה אותם ב-transform, בלי רינדור בכל פריים.
 */
export default function AreaScene({ area, stations, turn, place, childId, look, best, played, paused, ref, onHere, onBusy, onPlayed, onExit }: {
  area: Area
  stations: Station[]
  /** מספר האזור בכיתה: קובע באיזה מחסום מתחילים */
  turn: number
  /** המקום של האזור במפה: קרקע, צמחייה, מחסומים וזירה */
  place: Place
  childId: string
  look: Look
  best: Best
  /** התחנות ששיחקו בהן פעם אחת: המעבר פתוח */
  played: string[]
  /** החנות פתוחה מעל: הכול עומד */
  paused: boolean
  ref: React.Ref<AreaHandle>
  /** השיעור שהילד עומד הכי קרוב אליו */
  onHere: (stationId: string) => void
  /** קרב נפתח או נסגר */
  onBusy: (busy: boolean) => void
  /** answers = קרב שלם שנגמר. בלעדיו: תחנה שאין לה עדיין שאלות, והמעבר נפתח. מחזיר כמה מטבעות נוספו */
  onPlayed: (stationId: string, level: Level, answers?: Answer[]) => Promise<number>
  onExit: () => void
}) {
  const LP = useArt()
  const box = useRef<HTMLDivElement>(null), world = useRef<HTMLDivElement>(null), ground = useRef<HTMLDivElement>(null), things = useRef<HTMLDivElement>(null)
  const heroEl = useRef<HTMLDivElement>(null), mark = useRef<HTMLDivElement>(null), exit = useRef<HTMLButtonElement>(null)
  const guards = useRef(new Map<string, HTMLButtonElement>())
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const [near, setNear] = useState<string | null>(null)
  const [meeting, setMeeting] = useState<string | null>(null)
  /** הקרב הפתוח. הוא מכסה את האזור, והאזור נשאר מתחתיו ועומד: כך חוזרים בדיוק לאותו מקום */
  const [duel, setDuel] = useState<{ id: string; src: string } | null>(null)
  const fought = useRef(false)
  const [full, setFull] = useState(false)
  /** נגיעה לפני שהסצנה מוכנה: מחכה לפריים הראשון */
  const early = useRef<{ x: number; y: number } | null>(null), wanted = useRef<string | null>(null)

  useLayoutEffect(() => {
    const el = box.current!
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // דמות וחצי ברוחב של טלפון, 3.6 במחשב
  const view = useMemo(() => {
    if (!size?.w || !size.h) return null
    const n = 1.5 + 2.1 * Math.min(1, Math.max(0, (size.w - 360) / 740))
    const scale = Math.min(size.w / (n * STEP), size.h / 540), H = size.h / scale
    const top = Math.max(200, Math.min(290, H * .36))
    return { scale, H, VW: size.w / scale, field: layout(area.stations, top, H - 44, turn, place.blocks.length) }
  }, [size, area, turn, place])

  const live = useRef({ played, meeting, stop: !!duel || paused, onExit, onHere, look })
  useLayoutEffect(() => { live.current = { played, meeting, stop: !!duel || paused, onExit, onHere, look } })
  // פריט חדש מהחנות: הדמות נבנית מחדש. השוואה לפי התוכן, כי השמירה מחזירה אובייקט חדש
  const dressed = JSON.stringify(look)
  /** המקום של הילד נשמר כשגודל החלון משתנה (y ביחס לרצועה) */
  const kept = useRef<{ x: number; k: number } | null>(null)
  const act = useRef<{ go: (id: string) => void; jump: (id: string) => void; portal: () => void; cheer: () => void } | null>(null)

  // ---- הנוף ----
  useEffect(() => {
    const host = things.current, land = ground.current
    if (!LP || !view || !host || !land) return
    const { scale, H, VW, field } = view, k = scale * Math.min(size!.w < 700 ? 1.5 : 2, window.devicePixelRatio || 1)
    const s = scenery(LP, field, H, place, k, turn + 1)
    land.style.background = s.ground as string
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
  }, [LP, view, size, place, turn])

  // ---- הדמויות, התנועה והמצלמה ----
  useEffect(() => {
    const el = heroEl.current, stage = box.current, layer = world.current
    if (!LP || !view || !el || !stage || !layer) return
    const { scale: sc, H, VW, field } = view
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const unit = heroScale(LP, HERO_H)
    let open = new Set(live.current.played), openOf = live.current.played
    const at = (el: HTMLElement, p: P, lift = 0) => {
      // מי שלמטה קרוב יותר, וקצת גדול יותר
      const z = .9 + .2 * (p.y - field.top) / (field.bottom - field.top)
      el.style.transform = `translate3d(${(p.x * sc).toFixed(1)}px,${((p.y - lift) * sc).toFixed(1)}px,0) scale(${z.toFixed(3)})`
      el.style.zIndex = String(depth(p.y))
    }
    /** הגשר מוגבה מעט */
    const liftAt = (p: P) => { const b = field.barriers.find(b => place.blocks[b.kind].as === 'river' && Math.abs(b.x - p.x) < 60 && Math.abs(b.gap - p.y) < 50); return b ? Math.min(1, (64 - Math.abs(b.x - p.x)) / 14) * 9 : 0 }
    const mount = (host: HTMLElement, make: (p: any) => any, input: () => any, mind: any) => {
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
      ? settle(field, open, { x: kept.current.x, y: field.top + (field.bottom - field.top) * kept.current.k })
      : { x: startX(field.barriers, live.current.played), y: (first ?? field.barriers[0]).gap }
    let walking = false, face = .5, cheerUntil = 0, goal: Goal | null = null, held: { x: number; y: number } | null = null
    const mind = LP.mind({})
    const q = (n: number, s: number) => Math.round(n / s) * s
    const startHero = mount(el, p => LP.hero(live.current.look, { size: 100, ...p }), () => ({ idle: !live.current.meeting }), (now: number, inp: any) => {
      const cheer = now < cheerUntil, p = mind(now, { ...inp, pose: cheer ? 'cheer' : undefined, rot: Math.max(-.6, Math.min(.6, face)) })
      if (walking) return { ...p, pose: 'walk', expression: 'happy', rot: q(face, .25), t: (now / 1000 * WALK_T) % WALK_CYCLE }
      return { ...p, rot: q(p.rot, .1) }
    })
    let stopHero: (() => void) | null = startHero()

    // ---- הדמויות: חיות רק כשהן על המסך ----
    const people = field.barriers.map(b => {
      const el = guards.current.get(b.id)!, station = stations.find(s => s.id === b.id)!
      const g = { b, el, p: guardAt(field, b, open.has(b.id)), waveUntil: 0, talkUntil: 0, moving: false, stop: null as null | (() => void), start: () => () => {} }
      const input = () => {
        const dx = pos.x - g.p.x, dy = pos.y - g.p.y, close = Math.hypot(dx, dy) < NEAR * 1.5, now = performance.now()
        return {
          look: close ? [Math.max(-1, Math.min(1, dx / 90)), Math.max(-.6, Math.min(.6, dy / 160))] : null, idle: !live.current.meeting,
          pose: g.moving ? 'walk' : now < g.waveUntil ? 'wave' : undefined, talking: now < g.talkUntil, rot: g.moving ? -.75 : dx < 0 ? -.35 : .35,
        }
      }
      g.start = mount(el, p => LP.character(station.character, p), input, LP.mind({}))
      g.start()()       // פריים ראשון, גם למי שמחוץ למסך
      at(el, g.p, liftAt(g.p))
      return g
    })
    const personOf = (id: string) => people.find(g => g.b.id === id)!

    // ---- לאן הולכים ----
    const meet = (b: Barrier) => {
      const g = personOf(b.id)
      face = g.p.x > pos.x ? .8 : -.8
      g.talkUntil = performance.now() + 2600
      setMeeting(b.id)
    }
    const goTo = (to: P, then?: () => void) => {
      const r = route(field, open, pos, to)
      // מחסום סגור בדרך: הולכים עד הדמות, והיא מנופפת
      goal = { path: r.path, then: r.blocked ? () => { personOf(r.blocked!.id).waveUntil = performance.now() + 1700 } : then }
    }
    const goMeet = (id: string) => {
      const b = field.barriers.find(b => b.id === id)!, r = route(field, open, pos, meetAt(field, b, open.has(id), pos))
      if (r.blocked && r.blocked !== b) goTo({ x: b.x, y: b.gap })
      else goal = { path: r.path, then: () => meet(b) }
    }
    const ring = (p: P) => {
      const m = mark.current
      if (m) { m.style.left = p.x * sc + 'px'; m.style.top = p.y * sc + 'px'; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on') }
    }
    /** קפיצה מהכרטיס: הילד והמצלמה ליד הדמות, גם מעבר למחסום סגור. משם ההליכה נחסמת כרגיל, לשני הכיוונים */
    const jump = (id: string) => {
      const g = personOf(id), to = meetAt(field, g.b, open.has(id))
      setMeeting(null); goal = null; held = null; cheerUntil = 0
      pos.x = to.x; pos.y = to.y; face = .8
      camX = clampCam(pos.x)
      ring(pos); g.waveUntil = performance.now() + 1700
      g.el.focus({ preventScroll: true })
    }
    act.current = { go: id => { setMeeting(null); goMeet(id) }, jump, portal: () => { setMeeting(null); goTo(field.portal) }, cheer: () => { cheerUntil = performance.now() + 1500 } }

    const down = new Set<string>()
    const onKey = (e: KeyboardEvent) => {
      // בתוך רשימת השיעורים החצים גוללים אותה
      if (!KEYS[e.key] || live.current.stop || (e.type === 'keydown' && (e.target as HTMLElement).closest?.('.w-topics'))) return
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
      const p = aim()
      goTo(p); ring(p)
    }
    const onMove = (e: PointerEvent) => { if (held) held = { x: e.clientX, y: e.clientY } }
    const onUp = () => { held = null }
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey); window.addEventListener('blur', drop)
    stage.addEventListener('pointerdown', onDown); stage.addEventListener('pointermove', onMove)
    stage.addEventListener('pointerup', onUp); stage.addEventListener('pointercancel', onUp)

    // ---- המצלמה ----
    const clampCam = (x: number) => Math.max(0, Math.min(field.length - VW, x - VW / 2))
    let camX = clampCam(pos.x), camY = 0
    const aim = (): P => { const r = stage.getBoundingClientRect(); return { x: (held!.x - r.left) / sc + camX, y: (held!.y - r.top) / sc + camY } }

    let raf = 0, last = performance.now(), heldAt = last, stepN = 0, nearNow: string | null = null, hereNow = '', left = false
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      // בזמן קרב הכול עומד: המכשיר עובד רק על הקרב. גם כשהחנות פתוחה
      if (live.current.stop) {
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
          const g = people.find(g => !open.has(g.b.id) && dir.x * (g.b.x - pos.x) > 0 && Math.abs(g.b.x - pos.x) < 100)   // נתקעו במחסום סגור עם החצים
          if (g && now > g.waveUntil + 800) g.waveUntil = now + 1700
        }
      }
      kept.current = { x: pos.x, k: (pos.y - field.top) / (field.bottom - field.top) }
      at(el, pos, liftAt(pos))
      if (!left && Math.hypot(pos.x - field.portal.x, (pos.y - field.portal.y) * 1.6) < 34) { left = true; live.current.onExit(); return }

      exit.current?.toggleAttribute('data-open', Math.abs(pos.x - field.portal.x) < 230)   // נפתח כשמתקרבים

      // המצלמה. כשהחלון של הדמות מכסה את התחתית, העולם עולה
      const card = live.current.meeting ? stage.querySelector<HTMLElement>('.a-meet') : null
      const wantY = card ? Math.max(0, Math.min(BELOW, pos.y + 26 - (H - (card.offsetHeight + 24) / sc))) : 0, ease = still ? 1 : 1 - Math.exp(-dt * 7)
      // מעבר במקלדת בין הדמויות: המצלמה מראה את מי שבפוקוס, עד שהילד הולך
      const focus = !len && layer.contains(document.activeElement) && document.activeElement!.matches(':focus-visible') ? document.activeElement : null
      const camAt = focus ? people.find(g => g.el === focus)?.p.x ?? field.portal.x : pos.x
      camX += (clampCam(camAt) - camX) * ease; camY += (wantY - camY) * ease
      layer.style.transform = `translate3d(${(-camX * sc).toFixed(2)}px,${(-camY * sc).toFixed(2)}px,0)`

      // הדמויות
      let best = NEAR, id: string | null = null, closest = Infinity, here = ''
      for (const g of people) {
        const to = guardAt(field, g.b, open.has(g.b.id)), dx = to.x - g.p.x, dy = to.y - g.p.y, d = Math.hypot(dx, dy)
        g.moving = d > .5
        if (g.moving) { const m = still ? d : Math.min(d, SPEED * .5 * dt); g.p = { x: g.p.x + dx / d * m, y: g.p.y + dy / d * m }; at(g.el, g.p, liftAt(g.p)) }
        const seen = Math.abs(g.p.x - camX - VW / 2) < VW / 2 + 90
        if (seen && !g.stop) g.stop = g.start()
        else if (!seen && g.stop) { g.stop(); g.stop = null }
        const far = Math.hypot(g.p.x - pos.x, g.p.y - pos.y)
        if (far < best) { best = far; id = g.b.id }
        if (far < closest) { closest = far; here = g.b.id }
      }
      if (id !== nearNow) { nearNow = id; setNear(id) }
      if (here !== hereNow) { hereNow = here; live.current.onHere(here) }
      if (wanted.current) { jump(wanted.current); wanted.current = null }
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
  }, [LP, view, stations, dressed, place])

  useImperativeHandle(ref, () => ({ jump: id => { if (act.current) act.current.jump(id); else wanted.current = id } }), [])

  const close = useCallback(() => {
    setMeeting(null)
    if (meeting) guards.current.get(meeting)?.focus({ preventScroll: true })
  }, [meeting])

  // הקרב הוא צעד בהיסטוריה של הדפדפן, ולכן ״חזרה״ של הטלפון סוגרת אותו ולא את האזור. כל יציאה עוברת כאן
  // הרמה נבחרת בתחילת הקרב, ולכן הוא מקבל את השיא ואת המטבעות של שלוש הרמות
  const duelSrc = (s: Station) => `/practices/wordduel.html?${new URLSearchParams({ childId, topicId: s.id, foe: s.character, bg: place.arena, best: LEVELS.map(l => best[s.id]?.[l - 1] ?? 0).join(), coins: LEVELS.map(duelCoins).join(), courseStage: '3' })}`
  const startDuel = (s: Station) => { fought.current = false; window.history.pushState(null, ''); setMeeting(null); setDuel({ id: s.id, src: duelSrc(s) }) }
  const leaveDuel = () => window.history.back()
  useEffect(() => {
    if (!duel) return
    const onPop = () => {
      setDuel(null)
      if (fought.current) act.current?.cheer()
      guards.current.get(duel.id)?.focus({ preventScroll: true })
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [duel])
  const busy = !!duel
  useEffect(() => { onBusy(busy) }, [busy, onBusy])

  // ---- מסך מלא: כמו במשחקי הקורס. אמיתי איפה שאפשר, ובאייפון שכבה על כל המסך ----
  // מבקשים על כל הדף ולא על הסצנה, כי הקרב נפתח מחוץ לה
  const toggleFull = () => {
    setFull(!full)
    if (!full) document.documentElement.requestFullscreen?.().catch(() => {})
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  }
  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement) setFull(false) }
    document.addEventListener('fullscreenchange', onFs)
    return () => {
      document.removeEventListener('fullscreenchange', onFs)
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
  }, [])

  const met = meeting ? stations.find(s => s.id === meeting) : null
  const ahead = met && hasDuel(met) ? duelSrc(met) : null
  useEffect(() => { if (ahead) prefetch([ahead, ...PRACTICE_ASSETS]) }, [ahead])

  return (
    <>
      <div className="a-stage" ref={box} dir="ltr" data-full={full || undefined} onPointerDown={e => { if (!act.current) early.current = { x: e.clientX, y: e.clientY } }}>
        <button type="button" className="press c-practice-corner a-full" aria-label={full ? WORLD_UI.shrink : WORLD_UI.enlarge} title={full ? WORLD_UI.shrink : WORLD_UI.enlarge} onClick={toggleFull}>
          {full ? <ShrinkIcon /> : <EnlargeIcon />}
        </button>
        <button type="button" className="press c-practice-corner a-map" aria-label={WORLD_UI.back} title={WORLD_UI.back} onClick={onExit}><MapIcon /></button>
        <div className="a-world" ref={world} style={postVars(LP)}>
          <div ref={ground} className="a-ground" style={view ? { width: view.field.length * view.scale, height: (view.H + BELOW) * view.scale } : undefined} aria-hidden />
          <div ref={mark} className="a-mark" aria-hidden />
          <div className="a-live">
            <div ref={things} aria-hidden />
            {LP && stations.map((s, i) => (
              <button key={s.id} type="button" className="a-guard" data-near={near === s.id || undefined} data-played={played.includes(s.id) || undefined}
                ref={el => { if (el) guards.current.set(s.id, el); else guards.current.delete(s.id) }}
                aria-label={played.includes(s.id) ? `${s.name}, ${WORLD_UI.played}` : s.name} onClick={() => act.current?.go(s.id)}>
                <svg className="a-shadow" aria-hidden />
                <span className="w-board a-sign" dir="rtl"><span className="a-no">{i + 1}</span><span className="a-name">{s.name}{topStars(best, s.id) > 0 && <StarRow n={topStars(best, s.id)} />}</span>
                  {played.includes(s.id) && <i><svg viewBox="0 0 20 20" aria-hidden><path d="M5.5 10.3l3 3 6-6.3" /></svg></i>}</span>
                <span className="a-body" data-lp="" />
              </button>
            ))}
            {view && LP && (
              <button type="button" ref={exit} className="a-portal" aria-label={WORLD_UI.portal} onClick={() => act.current?.portal()}
                style={{ left: view.field.portal.x * view.scale, top: view.field.portal.y * view.scale, width: 92 * view.scale, zIndex: depth(view.field.portal.y) }}><Vortex /></button>
            )}
            <div ref={heroEl} className="a-kid" aria-hidden><svg className="a-shadow" /><div className="a-body" data-lp="" /></div>
          </div>
        </div>
        {met && <MeetCard key={met.id} station={met} onClose={close} onDuel={() => startDuel(met)}
          onPass={() => { setMeeting(null); onPlayed(met.id, 1); act.current?.cheer() }} />}
      </div>
      {duel && <PracticeStage key={duel.src} src={duel.src} full autoPlay bg="#DFF3FF" enlargeLabel={fill(WORLD_UI.duelOf, { name: stations.find(s => s.id === duel.id)!.name })} startLabel={WORLD_UI.duel}
        onComplete={(_passed, r) => { fought.current = true; return onPlayed(duel.id, r!.level!, r!.asked) }} onNext={leaveDuel} onExit={leaveDuel} />}
    </>
  )
}

/** מפה מקופלת לשלושה */
const MapIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 4L3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20" /></svg>

/** מתחילים לפני הדמות הראשונה שעוד לא שיחקו איתה; כששיחקו עם כולן, בתחילת האזור */
const startX = (barriers: Barrier[], played: string[]) => Math.max(70, (barriers.find(b => !played.includes(b.id)) ?? barriers[0]).x - 190)

/** הזווית של הדמות לכיוון ההליכה. הצידה עד 1.2 (מעבר לזה הפנים נעלמות), ולמעלה עם הגב אלינו */
function facing(dx: number, dy: number) {
  const a = Math.atan2(dx, dy / Math.sin(TILT)), n = Math.abs(a)
  return Math.abs(dy) < Math.abs(dx) * .45 ? Math.sign(dx) * 1.2 : n > 1.2 && dy > 0 ? Math.sign(a) * 1.2 : a
}
