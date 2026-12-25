'use client'
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fill } from '@/lib/course/content'
import type { Look } from '@/lib/shop/config'
import { WORLD_UI, gradeLetter, isDone, playedIn, type World } from '@/lib/worlds/content'
import { KID_H, PORTAL_W, SIGN_W, mapLayout } from '@/lib/worlds/mapLayout'
import { placeOf } from '@/lib/worlds/places'
import { useArt } from '@/components/course/LowPoly'
import { LiveHero } from '@/components/course/Hero'
import { groundTile, picture, sized, thingEl } from './areaArt'
import { flagArt } from './domainArt'
import { mapScenery } from './gradeArt'
import { postVars } from './placeArt'
import { FullButton } from './FullScreen'
import Meter from './Meter'
import Vortex from './Vortex'

const TILE = 320    // גובה פרוסה של הקרקע
const FLAG_H = 50
/** איפה המפה עמדה כשנכנסו לאזור */
export type MapSpot = { selected: number; height: number; top: number }
/** הרשימה שבכרטיס בוחרת אזור */
export type MapHandle = { go: (index: number) => void }

/** מילה עם מקף (״אי־שוויונות״) לא נשברת לשתי שורות */
const whole = (name: string) => name.replaceAll('־', '\u2060־\u2060')

/** מפת העולם: שביל עם פורטל, מבנה ושלט לכל אזור, ומקום אחר לכל ארבעה אזורים. גוללים חופשי.
 * לחיצה פותחת את הפורטל וסוגרת את הקודם, ולחיצה נוספת נכנסת */
export default function GradeMap({ world, selected, played, isNew, look, home, calm, spot, full, onFull, ref, onSelect, onEnter }: {
  world: World
  /** מיקום האזור ברשימה */
  selected: number
  /** אזור ששיחקו בכל התחנות שלו מקבל דגל */
  played: string[]
  /** עוד לא פגש אף דמות */
  isNew: boolean
  look: Look
  /** האזור האחרון ששיחקו בו: הדמות עומדת לידו */
  home: number
  calm: boolean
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
  const [width, setWidth] = useState(0)
  /** הפורטל שנלחץ. כל השאר סגורים, גם זה שהמפה נפתחה עליו */
  const [opened, setOpened] = useState<number | null>(null)
  useLayoutEffect(() => {
    const el = box.current!
    const ro = new ResizeObserver(() => setWidth(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const map = useMemo(() => (width ? mapLayout(world.areas.length, width) : null), [width, world])
  const done = world.areas.map(a => isDone(a, played)), doneKey = done.map(Number).join('')

  // ---- הנוף: תמונות על canvas, קודם מה שמול הילד ---- (אחרי הגלילה הראשונה, שקובעת מה זה)
  const placed = useRef(false)
  const reveal = useCallback((i: number, centre: boolean) => {
    const el = box.current, stop = map?.stops[i]
    if (!el || !map || !stop) return
    const y = stop.portal.y * map.scale, up = 124 * map.scale, down = 44 * map.scale
    if (centre) { el.scrollTop = y - 40 * map.scale - el.clientHeight / 2; return }
    const to = y - up < el.scrollTop ? y - up : y + down > el.scrollTop + el.clientHeight ? y + down - el.clientHeight : null
    if (to != null) el.scrollTo({ top: to, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }, [map])
  useLayoutEffect(() => {
    if (!map) return
    // בכניסה, וכשמספר הטורים משתנה: האזור שנבחר במרכז. בחזרה מאזור: כמו שהמפה הייתה
    const el = box.current!, was = spot.current, height = map.H * map.scale
    if (was && was.selected === selected && Math.abs(was.height - height) < 1) el.scrollTop = was.top
    else reveal(selected, true)
    // מהמקלדת ממשיכים מהאזור שנבחר: חצים גוללים, Tab עובר לאזור הבא ו-Enter נכנס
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
    if (!LP || !map || !flags.current) return
    const k = map.scale * Math.min(2, window.devicePixelRatio || 1), pic = picture(LP, sized(LP, size => flagArt(LP, size), FLAG_H), k)
    flags.current.replaceChildren(...map.stops.filter((_, i) => doneKey[i] === '1').map(s => thingEl({ parts: [{ pic, x: s.portal.x + s.dir * PORTAL_W * .36, y: s.portal.y + 4, foot: 0 }], foot: 0 }, map.scale, k)))
  }, [LP, map, doneKey])

  useLayoutEffect(() => {
    const el = box.current!
    if (map) return () => { spot.current = { selected, height: map.H * map.scale, top: el.scrollTop } }
  }, [map, selected, spot])

  const px = (n: number) => map!.scale * n
  const kid = map?.stops[home]
  const press = (i: number) => { if (i === opened) onEnter(i); else { setOpened(i); onSelect(i) } }
  useImperativeHandle(ref, () => ({ go: i => { reveal(i, true); press(i) } }))
  // מי שעוד לא שיחק: יד מצביעה על הפורטל שלידו, ואחרי שהוא נפתח, עליו
  const point = !isNew ? null : map?.stops[opened ?? selected]
  return (
    <>
    <FullButton on={full} toggle={onFull} />
    <div className="w-map" ref={box} dir="ltr">
      {map && (
        <div className="w-land" style={{ height: px(map.H), ...postVars(LP) }} data-big={map.scale >= 1.1 || undefined}>
          <div ref={ground} className="w-ground" aria-hidden />
          <ol aria-label={fill(WORLD_UI.areas, { g: gradeLetter(world.grade) })}>
            {world.areas.map((a, i) => {
              const { portal, sign, dir } = map.stops[i], on = i === selected, n = playedIn(a, played), max = a.stations.length
              // כל התחנה לחיצה: מהמבנה ועד קצה השלט
              const left = Math.min(portal.x - dir * 102, sign.x + dir * SIGN_W / 2), w = 102 + 118 + SIGN_W / 2
              return (
                <li key={a.id}>
                  <button type="button" className="w-stop" aria-current={on || undefined} aria-expanded={i === opened} aria-label={`${a.name}, ${done[i] ? WORLD_UI.done : fill(WORLD_UI.opened, { n, max })}`}
                    style={{ left: px(left), top: px(portal.y - 112), width: px(w), height: px(134) }}
                    onFocus={() => reveal(i, false)} onClick={() => press(i)}>
                    <span className="w-portal" data-open={i === opened || undefined} style={{ left: px(portal.x - left - PORTAL_W / 2), bottom: px(22 - PORTAL_W * .26), width: px(PORTAL_W) }}><Vortex /></span>
                    <span className="w-board w-sign" dir="rtl" style={{ left: px(sign.x - left - SIGN_W / 2), bottom: px(48), width: px(SIGN_W) }}><span>{whole(a.name)}</span><Meter n={n} max={max} /></span>
                  </button>
                </li>
              )
            })}
          </ol>
          <div ref={flags} className="w-flags" aria-hidden />
          {kid && <div className="w-hero" aria-hidden style={{ left: px(kid.portal.x - kid.dir * 42), top: px(kid.portal.y + 22), height: px(KID_H * 1.18) }}><LiveHero look={look} act={null} calm={calm} /></div>}
          {point && LP && <svg className="w-hand" aria-hidden viewBox="0 0 44 62" style={{ left: px(point.portal.x), top: px(point.portal.y - 34) }} dangerouslySetInnerHTML={{ __html: LP.flat.hand().inner }} />}
        </div>
      )}
    </div>
    </>
  )
}
