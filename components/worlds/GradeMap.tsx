'use client'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fill } from '@/lib/course/content'
import type { Look } from '@/lib/shop/config'
import { WORLD_UI, gradeLetter, isDone, type World } from '@/lib/worlds/content'
import { KID_H, PORTAL_W, SIGN_W, mapLayout } from '@/lib/worlds/mapLayout'
import { useArt } from '@/components/course/LowPoly'
import { LiveHero } from '@/components/course/Hero'
import { PORTAL } from '@/components/course/mapArt'
import { groundTile, picture, sized, thingEl, woodVars } from './areaArt'
import { flagArt } from './domainArt'
import { mapScenery } from './gradeArt'

const TILE = 480    // גובה פרוסה של הקרקע
const FLAG_H = 50
/** איפה המפה עמדה כשנכנסו לאזור */
export type MapSpot = { selected: number; height: number; top: number }

/** מילה עם מקף (״אי־שוויונות״) לא נשברת לשתי שורות */
const whole = (name: string) => name.replaceAll('־', '\u2060־\u2060')

/** מפת העולם: שביל עם פורטל, מבנה ושלט לכל אזור. גוללים חופשי. לחיצה בוחרת, ולחיצה נוספת נכנסת */
export default function GradeMap({ world, selected, played, look, home, calm, spot, onSelect, onEnter }: {
  world: World
  /** מיקום האזור ברשימה */
  selected: number
  /** אזור שכל המעברים בו נפתחו מקבל דגל */
  played: string[]
  look: Look
  /** האזור האחרון ששיחקו בו: הדמות עומדת לידו */
  home: number
  calm: boolean
  /** נשמר ביציאה מהמפה, כדי לחזור בדיוק לאותו מקום */
  spot: React.RefObject<MapSpot | null>
  onSelect: (index: number) => void
  onEnter: (index: number) => void
}) {
  const LP = useArt()
  const box = useRef<HTMLDivElement>(null), ground = useRef<HTMLDivElement>(null), flags = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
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

  useEffect(() => {
    const land = ground.current
    if (!LP || !map || !land) return
    const k = map.scale * Math.min(2, window.devicePixelRatio || 1)
    const s = mapScenery(LP, map, world.areas.map(a => a.domain), world.biome, k, world.grade)
    land.style.background = s.colors.base
    const from = (box.current!.scrollTop + box.current!.clientHeight / 2) / map.scale, off = (i: number) => Math.abs((i + .5) * TILE - from)
    const tiles = Array.from({ length: Math.ceil(map.H / TILE) }, (_, i) => i).sort((a, b) => off(a) - off(b))
    let timer = 0
    const paint = () => {
      const i = tiles.shift()
      if (i == null) return
      const h = Math.min(TILE, map.H - i * TILE), cv = groundTile(s, 0, i * TILE, map.W, h, k)
      cv.style.cssText = `position:absolute;left:0;top:${i * TILE * map.scale}px;width:100%;height:${h * map.scale + .5}px`
      land.appendChild(cv)
      timer = window.setTimeout(paint, tiles.length && off(tiles[0]) < TILE * 1.2 ? 0 : 60)
    }
    paint()
    return () => {
      clearTimeout(timer)
      for (const cv of land.querySelectorAll('canvas')) cv.width = cv.height = 0
      land.replaceChildren()
    }
  }, [LP, map, world])

  useEffect(() => {
    if (!LP || !map || !flags.current) return
    const pic = picture(LP, sized(LP, size => flagArt(LP, size), FLAG_H), map.scale * Math.min(2, window.devicePixelRatio || 1))
    flags.current.replaceChildren(...map.stops.filter((_, i) => doneKey[i] === '1').map(s => thingEl({ pic, x: s.portal.x + s.dir * PORTAL_W * .36, y: s.portal.y + 4, foot: 0 }, map.scale)))
  }, [LP, map, doneKey])

  useLayoutEffect(() => {
    const el = box.current!
    if (map) return () => { spot.current = { selected, height: map.H * map.scale, top: el.scrollTop } }
  }, [map, selected, spot])

  const px = (n: number) => map!.scale * n
  const kid = map?.stops[home]
  return (
    <div className="w-map" ref={box} dir="ltr">
      {map && (
        <div className="w-land" style={{ height: px(map.H), ...woodVars(LP) }} data-big={map.scale >= 1.1 || undefined}>
          <div ref={ground} className="w-ground" aria-hidden />
          <ol aria-label={fill(WORLD_UI.areas, { g: gradeLetter(world.grade) })}>
            {world.areas.map((a, i) => {
              const { portal, sign, dir } = map.stops[i], on = i === selected
              // כל התחנה לחיצה: מהמבנה ועד קצה השלט
              const left = Math.min(portal.x - dir * 126, sign.x + dir * SIGN_W / 2), w = 126 + 118 + SIGN_W / 2
              return (
                <li key={a.id}>
                  <button type="button" className="w-stop" aria-current={on || undefined} aria-label={done[i] ? `${a.name}, ${WORLD_UI.done}` : a.name}
                    style={{ left: px(left), top: px(portal.y - 112), width: px(w), height: px(134) }}
                    onFocus={() => reveal(i, false)} onClick={() => (on ? onEnter(i) : onSelect(i))}>
                    <span className="w-portal" style={{ left: px(portal.x - left - PORTAL_W / 2), bottom: px(22 - PORTAL_W * .26), width: px(PORTAL_W) }}>{PORTAL}</span>
                    <span className="w-board w-sign" dir="rtl" style={{ left: px(sign.x - left - SIGN_W / 2), bottom: px(48), width: px(SIGN_W) }}><span>{whole(a.name)}</span></span>
                  </button>
                </li>
              )
            })}
          </ol>
          <div ref={flags} className="w-flags" aria-hidden />
          {kid && <div className="w-hero" aria-hidden style={{ left: px(kid.portal.x - kid.dir * 42), top: px(kid.portal.y + 22), height: px(KID_H * 1.18) }}><LiveHero look={look} act={null} calm={calm} /></div>}
        </div>
      )}
    </div>
  )
}
