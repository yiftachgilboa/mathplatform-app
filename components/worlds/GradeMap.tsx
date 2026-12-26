'use client'
import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fill } from '@/lib/course/content'
import type { Look } from '@/lib/shop/config'
import { WORLD_UI, gradeLetter, isDone, playedIn, type World } from '@/lib/worlds/content'
import type { P } from '@/lib/worlds/field'
import { GATE, KID_H, PORTAL_W, SIGN_W, mapLayout, quietLayout, quietScale, type MapLayout } from '@/lib/worlds/mapLayout'
import { lengthOf, trailOf, wayTo } from '@/lib/worlds/mapWalk'
import { placeOf } from '@/lib/worlds/places'
import { TILT } from '@/components/course/mapBuildings'
import { useArt } from '@/components/course/LowPoly'
import { warmSound } from '@/lib/shop/client'
import { footstep } from '@/components/course/mapArt'
import { depth, groundTile, picture, sized, thingEl } from './areaArt'
import { flagArt } from './domainArt'
import { mapScenery } from './gradeArt'
import { gateArt, postVars } from './placeArt'
import { FullButton } from './FullScreen'
import Meter from './Meter'
import Vortex from './Vortex'
import { HERO_H, RUN, facing, heroIn, hopOf, mounter, stepOf, turnTo } from './walker'

const TILE = 320    // גובה פרוסה של הקרקע
const FLAG_H = 50
/** הילד במפה קטן מהילד באזור, והצעדים והמהירות קטנים איתו */
const SMALL = KID_H / HERO_H
const PACE = 205        // יחידות בשנייה, בחצים. אל שער: לפחות זה, ומהר יותר כשהדרך ארוכה
const TIME = 2        // שניות, לכל היותר, עד השער. אחר כך עוד רגע של כניסה
const OPEN = 75         // מכאן הפורטל מופיע
const GATEWAY = 22      // בחצים: מכאן נכנסים. השביל עובר קצת רחוק יותר, ולכן אפשר לעבור ליד שער בלי להיכנס
const OPENS = 260, STEPS = 380   // אלפיות שנייה: הפורטל גדל, ואז הילד נכנס
const KEYS: Record<string, P> = { ArrowRight: { x: 1, y: 0 }, ArrowLeft: { x: -1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } }
/** איפה המפה עמדה כשנכנסו לאזור */
export type MapSpot = { selected: number; height: number; top: number }
/** הרשימה שבכרטיס בוחרת אזור */
export type MapHandle = { go: (index: number) => void }

/** מילה עם מקף (״אי־שוויונות״) לא נשברת לשתי שורות */
const whole = (name: string) => name.replaceAll('־', '\u2060־\u2060')

/** הגלילה שבה תחנה עומדת באמצע המסך */
const middle = (map: MapLayout, i: number, el: HTMLElement) => map.stops[i].portal.y * map.scale - 40 * map.scale - el.clientHeight / 2

/** מפת העולם: שביל עם פורטל, מבנה ושלט לכל אזור, ומקום אחר לכל ארבעה אזורים. גוללים חופשי.
 * לחיצה על שער, על שלט או על נושא ברשימה: הילד הולך לשם ונכנס. אפשר גם ללכת בחצים ובנגיעה בשטח */
export default function GradeMap({ world, selected, played, isNew, look, calm, quiet, spot, full, onFull, ref, onSelect, onEnter }: {
  world: World
  /** האזור שהילד עומד לידו או הולך אליו */
  selected: number
  /** אזור ששיחקו בכל התחנות שלו מקבל דגל */
  played: string[]
  /** עוד לא פגש אף דמות */
  isNew: boolean
  look: Look
  /** החנות פתוחה: הכול עומד */
  calm: boolean
  /** המפה השקטה, לבדיקה */
  quiet?: boolean
  /** נשמר ביציאה מהמפה, כדי לחזור בדיוק לאותו מקום */
  spot: React.RefObject<MapSpot | null>
  full: boolean
  onFull: () => void
  ref: React.Ref<MapHandle>
  onSelect: (index: number) => void
  onEnter: (index: number) => void
}) {
  const LP = useArt()
  const box = useRef<HTMLDivElement>(null), ground = useRef<HTMLDivElement>(null), flags = useRef<HTMLDivElement>(null)
  const area = useRef<HTMLDivElement>(null), kid = useRef<HTMLDivElement>(null), mark = useRef<HTMLDivElement>(null)
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const el = box.current!
    const ro = new ResizeObserver(() => setSize({ width: el.clientWidth, height: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const zoom = quiet ? quietScale(width, height) : 0
  const map = useMemo(() => (!width ? null : zoom ? quietLayout(world.areas.length, width, zoom) : mapLayout(world.areas.length, width)), [width, zoom, world])
  /** במפה השקטה השער הוא תמונה מעל הנוף, שגדלה כשמתקרבים */
  const gate = useMemo(() => {
    if (!LP || !map?.quiet) return null
    const { cv, box: b, shadow } = picture(LP, gateArt(LP, GATE.rx, GATE.rz, TILT), map.scale * Math.min(2, window.devicePixelRatio || 1))
    return { src: cv.toDataURL(), b, shadow }
  }, [LP, map])
  const done = world.areas.map(a => isDone(a, played)), doneKey = done.map(Number).join('')

  // ---- הנוף: תמונות על canvas, קודם מה שמול הילד ---- (אחרי הגלילה הראשונה, שקובעת מה זה)
  const placed = useRef(false)
  useLayoutEffect(() => {
    if (!map) return
    // בכניסה, וכשמספר הטורים משתנה: האזור שנבחר במרכז. בחזרה מאזור: כמו שהמפה הייתה
    const el = box.current!, was = spot.current, height = map.H * map.scale
    if (was && was.selected === selected && Math.abs(was.height - height) < 1) el.scrollTop = was.top
    else el.scrollTop = middle(map, selected, el)
    // מהמקלדת ממשיכים מהאזור שנבחר: חצים מוליכים את הילד, Tab עובר לאזור הבא ו-Enter הולך אליו
    if (!placed.current) { placed.current = true; box.current!.querySelector<HTMLElement>('[aria-current]')!.focus({ preventScroll: true, focusVisible: false } as FocusOptions) }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- בחירה של אזור לא מרכזת אותו
  }, [map])

  // רק הפרוסות שליד החלון מצוירות. מה שרחוק נמחק, ועד הציור רואים את צבעי הקרקע
  useEffect(() => {
    const land = ground.current, el = box.current!
    if (!LP || !map || !land) return
    const k = map.scale * Math.min(2, window.devicePixelRatio || 1)
    const s = mapScenery(LP, map, world.areas.map(a => a.domain), world.areas.map((_, i) => placeOf(world.places, i)), k, world.grade)
    s.under.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
    land.replaceChildren(s.under)
    const tiles = new Map<number, HTMLCanvasElement>(), count = Math.ceil(map.H / TILE)
    let timer = 0
    const look = () => {
      const view = el.clientHeight / map.scale, top = el.scrollTop / map.scale, mid = (top + view / 2) / TILE - .5
      const within = (i: number, more: number) => (i + 1) * TILE > top - view * more && i * TILE < top + view * (1 + more)
      for (const [i, cv] of tiles) if (!within(i, 1.3)) { cv.remove(); cv.width = cv.height = 0; tiles.delete(i) }
      s.forget(top - view * 1.3, top + view * 2.3)
      return Array.from({ length: count }, (_, i) => i).filter(i => !tiles.has(i) && within(i, .7)).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))
    }
    const paint = () => {
      timer = 0
      const [i, ...more] = look()
      if (i == null) return
      const h = Math.min(TILE, map.H - i * TILE), part = s.slice(i * TILE, h), t0 = performance.now()
      // תמונה חדשה היא עבודה: כמה בכל פעם, כדי שהגלילה והמגע לא ייתקעו
      for (const t of part.flat) if (t.pic && performance.now() - t0 > 24) { timer = window.setTimeout(paint, 0); return }
      const cv = groundTile(part, 0, i * TILE, map.W, h, k)
      cv.style.cssText = `position:absolute;left:0;top:${i * TILE * map.scale}px;width:100%;height:${h * map.scale + .5}px`
      land.appendChild(cv); tiles.set(i, cv)
      if (more.length) timer = window.setTimeout(paint, 0)
    }
    const onScroll = () => { timer ||= window.setTimeout(paint, 30) }
    timer = window.setTimeout(paint, 0)
    el.addEventListener('scroll', onScroll, { passive: true })
    const ro = new ResizeObserver(onScroll)
    ro.observe(el)
    return () => {
      clearTimeout(timer); ro.disconnect(); el.removeEventListener('scroll', onScroll)
      s.forget(Infinity, Infinity)
      for (const cv of land.querySelectorAll('canvas')) cv.width = cv.height = 0
      land.replaceChildren()
    }
  }, [LP, map, world])

  useEffect(() => {
    if (!LP || !map || map.quiet || !flags.current) return
    const k = map.scale * Math.min(2, window.devicePixelRatio || 1), pic = picture(LP, sized(LP, size => flagArt(LP, size), FLAG_H), k)
    flags.current.replaceChildren(...map.stops.filter((_, i) => doneKey[i] === '1').map(s => thingEl({ parts: [{ pic, x: s.portal.x + s.dir * PORTAL_W * .36, y: s.portal.y + 4, foot: 0 }], foot: s.portal.y + 4 }, map.scale, k)))
  }, [LP, map, doneKey])

  useLayoutEffect(() => {
    const el = box.current!
    if (map) return () => { spot.current = { selected, height: map.H * map.scale, top: el.scrollTop } }
  }, [map, selected, spot])

  // ---- הילד: הולך אל שער, בחצים או אל נקודה בשטח. המצלמה זזה רק כשהוא הולך, וגלילה באמצע משחררת אותה ----
  const live = useRef({ look, calm, selected, onSelect, onEnter })
  useLayoutEffect(() => { live.current = { look, calm, selected, onSelect, onEnter } })
  const act = useRef<{ go: (i: number) => void; show: (i: number) => void } | null>(null)
  /** נבחר לפני שהמפה מוכנה */
  const wanted = useRef<number | null>(null)
  /** איפה הילד עומד: נשמר כשהלבוש שלו מתחלף */
  const stood = useRef<{ map: MapLayout; pos: P } | null>(null)
  const dressed = JSON.stringify(look)
  useEffect(warmSound, [])
  useLayoutEffect(() => {
    const el = box.current!, land = area.current, host = kid.current
    if (!LP || !map || !land || !host) return
    const sc = map.scale, trail = trailOf(map), still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const portals = [...land.querySelectorAll<HTMLElement>('.w-portal')], body = host.querySelector<HTMLElement>('.a-body')!
    const home = map.stops[live.current.selected], pos: P = stood.current?.map === map ? stood.current.pos : { x: home.portal.x - home.dir * 42, y: home.portal.y + 22 }
    stood.current = { map, pos }
    let walking = false, gait = 0, face = .5, speed = PACE, pace = PACE, stepN = 0, raf = 0, last = performance.now()
    let path: P[] = [], goal: number | null = null, entering: { i: number; t0: number; from: P } | null = null
    /** cam = לאן המפה נגללת, view = איפה היא עכשיו (גם חלקי פיקסל), ו-held = איפה השארנו אותה: אם היא במקום אחר, הילד גלל בעצמו */
    let cam: number | null = null, view = el.scrollTop, held = view, follow = false
    /** נכנס מהקצה העליון: מחכה, בלי שרואים אותו, עד שהמפה כמעט הגיעה */
    let late = false
    const down = new Set<string>()
    const start = heroIn(LP, mounter(LP, KID_H, sc), host, () => live.current.look, () => ({ walking, running: speed / SMALL > RUN, gait, face }))
    let stop: (() => void) | null = start()

    const limit = (top: number) => Math.max(0, Math.min(el.scrollHeight - el.clientHeight, top))
    const scroll = (top: number) => { el.scrollTop = view = top; held = el.scrollTop }
    /** הגלילה שמראה את כל התחנה: כמה שפחות, ורחוק מאוד = באמצע המסך */
    const showing = (i: number) => {
      const y = map.stops[i].portal.y * sc, up = y - 124 * sc, end = y + 44 * sc - el.clientHeight, now = el.scrollTop, to = Math.max(end, Math.min(up, now))
      return limit(Math.abs(to - now) > el.clientHeight * 1.2 ? middle(map, i, el) : to)
    }
    /** מתחיל לגלול. רחוק: קופצים כמעט עד הסוף, ולא מציירים את כל הדרך */
    const move = (to: number) => {
      if (still) { scroll(to); cam = null; return }
      const way = to - el.scrollTop, most = el.clientHeight * .6
      scroll(Math.abs(way) > el.clientHeight * 1.2 ? to - Math.sign(way) * most : el.scrollTop); cam = to
    }
    const stand = () => {
      host.style.transform = `translate3d(${(pos.x * sc).toFixed(1)}px,${(pos.y * sc).toFixed(1)}px,0)`
      host.style.zIndex = String(depth(pos.y))
    }
    const seenFrom = (top: number) => pos.y > top + 8 && pos.y - KID_H < top + el.clientHeight / sc
    const walkOn = (way: P[]) => { path = [...way]; pace = Math.max(PACE, lengthOf(pos, way) / TIME); speed = Math.max(speed, pace * .7) }
    const go = (i: number) => {
      if (entering) return
      if (still) { live.current.onEnter(i); return }
      const to = showing(i), top = to / sc, here = seenFrom(top), way = wayTo(trail, here ? { ...pos } : null, i, top)
      follow = false; move(to); late = !here
      pos.x = way.start.x; pos.y = way.start.y; goal = i; walkOn(way.path)
      live.current.onSelect(i)
    }
    act.current = { go, show: i => move(showing(i)) }

    const inside = (p: P): P => ({ x: Math.max(18, Math.min(map.W - 18, p.x)), y: Math.max(50, Math.min(map.H - 12, p.y)) })
    // click ולא pointerdown: נגיעה שהפכה לגלילה לא מגיעה לכאן
    const onTap = (e: MouseEvent) => {
      if (entering || live.current.calm || (e.target as HTMLElement).closest('button')) return
      const r = land.getBoundingClientRect(), p = inside({ x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc }), top = el.scrollTop / sc
      if (!seenFrom(top)) { pos.x = p.x; pos.y = top }
      goal = null; cam = null; follow = late = false; walkOn([p])
      const m = mark.current!
      m.style.left = `${p.x * sc}px`; m.style.top = `${p.y * sc}px`; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on')
    }
    const onKey = (e: KeyboardEvent) => {
      if (!KEYS[e.key]) return
      if (e.type === 'keyup') { down.delete(e.key); return }
      if (live.current.calm || e.ctrlKey || e.altKey || e.metaKey || (e.target as HTMLElement).closest?.('.w-topics')) return
      e.preventDefault()
      if (!e.repeat) follow = true
      down.add(e.key); path = []; goal = null; cam = null; late = false
    }
    const drop = () => down.clear()
    land.addEventListener('click', onTap)
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey); window.addEventListener('blur', drop)

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(.12, (now - last) / 1000); last = now
      if (live.current.calm) { stop?.(); stop = null; drop(); return }
      stop ??= start()
      if (wanted.current != null) { const i = wanted.current; wanted.current = null; go(i); if (still) return }

      const was = { ...pos }, arrows = { x: 0, y: 0 }
      if (entering) {
        // הפורטל גדל, והילד נכנס לתוכו ונעלם
        const { i, t0, from } = entering, t = Math.max(0, Math.min(1, (now - t0 - OPENS) / STEPS)), to = map.stops[i].portal
        pos.x = from.x + (to.x - from.x) * t; pos.y = from.y + (to.y - from.y) * t
        walking = t > 0; face = turnTo(face, Math.PI, dt); if (walking) gait += dt * 1.6
        host.style.opacity = String(Math.min(1, (1 - t) * 2)); stand()
        if (t === 1) { cancelAnimationFrame(raf); live.current.onEnter(i) }
        return
      }
      for (const key of down) { arrows.x += KEYS[key].x; arrows.y += KEYS[key].y }
      const steer = Math.hypot(arrows.x, arrows.y)
      if (late && (cam === null || Math.abs(cam - view) < 12)) { late = false; stand() }
      host.style.opacity = late ? '0' : ''
      if (steer) {
        speed = PACE
        Object.assign(pos, inside({ x: pos.x + arrows.x / steer * speed * dt, y: pos.y + arrows.y / steer * speed * dt }))
      } else if (!late) for (let left = speed * dt; path.length && left > 0;) {
        const to = path[0], d = Math.hypot(to.x - pos.x, to.y - pos.y), m = Math.min(left, d)
        if (d < .01) { path.shift(); continue }
        pos.x += (to.x - pos.x) / d * m; pos.y += (to.y - pos.y) / d * m; left -= m
      }
      const dx = pos.x - was.x, dy = pos.y - was.y, moved = Math.hypot(dx, dy)
      walking = moved > .01
      if (walking) {
        face = turnTo(face, facing(dx, dy), dt); gait += stepOf(moved, speed, dt, SMALL)
        if (!steer) speed = Math.min(pace, speed + pace * 1.4 * dt)
        const n = Math.floor(gait * 2)
        if (n !== stepN) { stepN = n; footstep(n) }
        stand()
      } else speed = PACE
      land.toggleAttribute('data-walk', walking)
      body.style.transform = walking && speed / SMALL > RUN && !still ? `translateY(${(-hopOf(gait, SMALL) * sc).toFixed(1)}px)` : ''

      // השערים: מי שקרוב נפתח, ומי שהגיעו אליו נכנסים אליו
      let near = 0, best = Infinity, met: number | null = goal !== null && !late && !path.length ? goal : null
      map.stops.forEach(({ portal: p }, i) => {
        const d = Math.hypot(p.x - pos.x, p.y - pos.y)
        if (d < best) { best = d; near = i }
        portals[i].toggleAttribute('data-open', map.quiet && goal !== null ? i === goal : d < OPEN)
        if (steer && walking && Math.hypot(p.x - pos.x, (p.y - pos.y) * 1.6) < GATEWAY) met = i
      })
      const beside = met ?? goal ?? near
      if (walking && beside !== live.current.selected && (goal !== null || best < 150)) live.current.onSelect(beside)
      if (met !== null) { entering = { i: met, t0: now, from: { ...pos } }; path = []; goal = null; down.clear(); portals[met].toggleAttribute('data-open', true) }

      // המצלמה: אל השער שנבחר, או אחרי מי שהולך בחצים
      const aim = follow && steer ? limit(pos.y * sc - el.clientHeight / 2) : cam
      if (aim === null) return
      const at = el.scrollTop
      if (Math.abs(at - held) > 2) { if (cam !== null) { cam = null; return } view = at }
      view = still || Math.abs(aim - view) > el.clientHeight * 1.5 ? aim : view + (aim - view) * (1 - Math.exp(-dt * 7))
      if (Math.abs(aim - view) < .5) { view = aim; cam = null }
      el.scrollTop = view; held = el.scrollTop
    }
    stand(); raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf); stop?.(); act.current = null; host.style.opacity = ''
      land.removeEventListener('click', onTap)
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); window.removeEventListener('blur', drop)
    }
  }, [LP, map, dressed])

  const press = (i: number) => { if (act.current) act.current.go(i); else wanted.current = i }
  useImperativeHandle(ref, () => ({ go: press }))

  const px = (n: number) => map!.scale * n
  // מי שעוד לא שיחק: יד מצביעה על השער שלידו
  const point = isNew ? map?.stops[selected] : null
  return (
    <>
    <FullButton on={full} toggle={onFull} />
    <div className="w-map" ref={box} dir="ltr">
      {map && (
        <div ref={area} className="w-land" style={{ height: px(map.H), ...postVars(LP) }} data-big={(!quiet && map.scale >= 1.1) || undefined} data-quiet={quiet || undefined}>
          <div ref={ground} className="w-ground" aria-hidden />
          <ol aria-label={fill(WORLD_UI.areas, { g: gradeLetter(world.grade) })}>
            {world.areas.map((a, i) => {
              const { portal, sign, dir } = map.stops[i], on = i === selected, n = playedIn(a, played), max = a.stations.length
              // כל התחנה לחיצה: מהמבנה ועד קצה השלט
              const back = quiet ? PORTAL_W / 2 + 3 : 102, left = Math.min(portal.x - dir * back, sign.x + dir * SIGN_W / 2), w = back + Math.abs(sign.x - portal.x) + SIGN_W / 2
              return (
                <li key={a.id}>
                  <button type="button" className="w-stop" aria-current={on || undefined} aria-label={`${a.name}, ${done[i] ? WORLD_UI.done : fill(WORLD_UI.opened, { n, max })}`}
                    style={{ left: px(left), top: px(portal.y - 112), width: px(w), height: px(134), zIndex: depth(portal.y) }}
                    onFocus={e => { if (e.currentTarget.matches(':focus-visible')) act.current?.show(i) }} onClick={() => press(i)}>
                    <span className="w-portal" style={{ left: px(portal.x - left - PORTAL_W / 2), bottom: px(22 - PORTAL_W * .26), width: px(PORTAL_W) }}>
                      {gate && <svg className="w-gate" viewBox={`${gate.b.x0} ${gate.b.y0} ${gate.b.x1 - gate.b.x0} ${gate.b.y1 - gate.b.y0}`} style={{ left: px(PORTAL_W / 2 + gate.b.x0), bottom: px(PORTAL_W * .26 + 4 - gate.b.y1), width: px(gate.b.x1 - gate.b.x0) }}>
                        <g fill="#1d2a10" opacity=".26" dangerouslySetInnerHTML={{ __html: gate.shadow }} /><image href={gate.src} x={gate.b.x0} y={gate.b.y0} width={gate.b.x1 - gate.b.x0} height={gate.b.y1 - gate.b.y0} />
                      </svg>}
                      <Vortex /></span>
                    <span className="w-board w-sign" dir="rtl" style={{ left: px(sign.x - left - SIGN_W / 2), bottom: px(48), width: px(SIGN_W), ...(quiet && { fontSize: Math.max(15, px(12.5)) }) }}><span>{whole(a.name)}</span>{(!quiet || n > 0) && <Meter n={n} max={max} />}</span>
                  </button>
                </li>
              )
            })}
          </ol>
          <div ref={flags} className="w-flags" aria-hidden />
          <div ref={mark} className="a-mark" aria-hidden />
          <div ref={kid} className="a-kid" aria-hidden><svg className="a-shadow" /><div className="a-body" data-lp="" /></div>
          {point && LP && <svg className="w-hand" aria-hidden viewBox="0 0 44 62" style={{ left: px(point.portal.x), top: px(point.portal.y - 34) }} dangerouslySetInnerHTML={{ __html: LP.flat.hand().inner }} />}
        </div>
      )}
    </div>
    </>
  )
}
