'use client'
import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { houseShop, type ShopState } from '@/lib/shop/config'
import { warmSound, type ShopReply } from '@/lib/shop/client'
import { LEVELS, WORLD_UI, hasDuel, topStars, type Answer, type Area, type Best, type Level, type Station } from '@/lib/worlds/content'
import type { Place } from '@/lib/worlds/places'
import { LOW, TEMPLE, TEMPLE_ID, findSpot, tallOf, viewFor, type Spot } from '@/lib/worlds/land'
import { FILL, useMagic } from '@/lib/worlds/magic'
import { useSpells } from '@/lib/worlds/mySpells'
import { spellQuery } from '@/lib/worlds/spells'
import { markSearched, searchedToday } from '@/lib/worlds/searched'
import { dayAt, treasure, type Prize } from '@/lib/worlds/treasure'
import { before, carry, guardAt, meetAt, roadOf, route, settle, solids, stretchAt, stroll, touches, walk, type Barrier, type Field, type House, type P, type Site } from '@/lib/worlds/field'
import { useArt } from '@/components/course/LowPoly'
import Shop, { CoinPill, type ShopHandle } from '@/components/course/Shop'
import { HouseIcon } from '@/components/course/ShopArt'
import { TILT } from '@/components/course/mapBuildings'
import { footstep } from '@/components/course/mapArt'
import PracticeStage, { EnlargeIcon, ShrinkIcon } from '@/components/course/PracticeStage'
import { PRACTICE_ASSETS, prefetch } from '@/lib/course/practice'
import { fill } from '@/lib/course/content'
import { duelCoins } from '@/lib/shop/config'
import StarRow, { Back } from './StarRow'
import { depth, frameOf, groundTile, heroScale, landscape, release, thingEl } from './areaArt'
import { HANG, doorEl } from './houseArt'
import { postVars } from './placeArt'
import { flyToPurse, prizeEl, warmPrizes, rustle, sounds } from './prizeArt'
import MagicMeter from './MagicMeter'
import Temple, { type TempleHandle } from './Temple'
import { flyToMeter, forgetTemple, magicSounds, standTemple } from './templeArt'
import Vortex from './Vortex'
import './area.css'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

const HERO_H = 104      // גובה הילד ביחידות העולם
const SPEED = 235       // יחידות בשנייה, לפחות
const BETWEEN = 5       // שניות מדמות לדמות לאורך השביל, במסך הרגיל. במסך מלא נשארת אותה מהירות על המסך, והדרך ארוכה יותר
const HOP = 7           // בריצה הילד קופץ מצעד לצעד: כך הצעד הארוך נראה כמו ריצה ולא כמו החלקה
const CADENCE = 3       // מחזורי רגליים בשנייה, לכל היותר. מהר יותר נראה כמו רעד
const RUN = 330         // מהמהירות הזאת רצים
/** כמה יחידות עוברים במחזור של הרגליים, וכמה שניות הוא נמשך בספרייה (LP.poses). הרגליים זזות לפי הדרך ולא לפי השעון */
const GAIT = { walk: { stride: 125, cycle: 1 / 1.5 }, run: { stride: 160, cycle: 1 / 2.4 } }
const TILE = 640        // רוחב פס של העולם
const AHEAD = .7, KEEP = 1   // כמה רוחבי מסך מכל צד נבנים מראש, ומעבר לכמה משתחררים
const NEAR = 150        // מכאן השלט המלא מופיע והדמות מסתכלת על הילד
const TOUCH = 86        // מכאן הילד נוגע במציאה שליד הדרך
const SHOW: Record<Prize, number> = { coin: 1300, gem: 1900 }   // כמה זמן המטמון מסתובב מעל הראש
const BUMP = 48         // בחצים: מכאן הילד נוגע גם בפרח, בשיח או בסלע שהם רק נוף, ובעצם שכבר חיפשו בו
const REVEAL = 250      // מכאן הפורטל מופיע
const PRIZE = 46        // הגודל שלו, ביחידות העולם
const DOORWAY = 26      // מכאן הילד עומד מול הדלת של בית, ומעבר ל-AWAY הוא כבר התרחק ממנה
const AWAY = 46
const OPENS = 240, STEPS = 420   // אלפיות שנייה: הדלת נפתחת, ואז הילד נכנס
const CLIMB = 62        // כמה הילד עולה במדרגות המקדש כשהוא נכנס
const LOOK = 3000       // כמה זמן המצלמה מראה את המקדש שהופיע
const WIDE = 760        // מרוחב כזה מד הקסם שוכב ליד הכפתור, ובצר ממנו הוא עומד מתחתיו
const LOWEST = 400      // בחלון נמוך (טלפון שוכב) הוא תמיד שוכב
const SPARKS = 5        // כמה ניצוצות לכל היותר עפים למד אחרי קרב
const KID = 'kid'       // מי שמדבר ב-said, כשזה הילד עצמו
const KEYS: Record<string, P> = { ArrowRight: { x: 1, y: 0 }, ArrowLeft: { x: -1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } }

/** find = הולכים אל מציאה: היא נפתחת כשמגיעים, ולא בדרך */
type Goal = { path: P[]; then?: () => void; find?: string; portal?: boolean }
/** נמצא מטמון, ביום day */
export type OnFound = (find: string, day: string, prize: Prize) => void
/** הכרטיס שליד האזור קופץ לשיעור */
export type AreaHandle = { jump: (id: string) => void; /** יוצא מהחנות של בית או מהמקדש, אם נכנסו */ leaveHouse: () => void }

/**
 * אזור: מטיילים ימינה בין דמויות, ועוברים רק דרכן. החישוב (מה חוסם, איך מגיעים) ב-lib/worlds/field.ts.
 * עומד בתוך השלב של WorldScreen, במקום המפה. במסך מלא הוא מכסה את הכרטיסים.
 * הנוף נבנה בפסים סביב המצלמה, ומה שהתרחק משתחרר.
 * React בונה את האלמנטים; לולאה אחת מזיזה אותם ב-transform, בלי רינדור בכל פריים.
 */
export default function AreaScene({ area, stations, turn, place, childId, shop, best, played, skipped, paused, ref, onHere, onBusy, onPlayed, onSkipped, onFound, onLanded, onShop, onExit }: {
  area: Area
  stations: Station[]
  /** מספר האזור בכיתה: קובע באיזה מחסום מתחילים */
  turn: number
  /** המקום של האזור במפה: קרקע, צמחייה, מחסומים וזירה */
  place: Place
  childId: string
  /** הבגדים של הילד, והמטבעות (מוצגים רק במסך מלא, כשהכרטיס מוסתר) */
  shop: ShopState
  best: Best
  /** המעבר פתוח אצל מי ששיחקו איתו, וגם אצל מי שהתחילו איתו קרב ויצאו */
  played: string[]
  skipped: string[]
  /** החנות פתוחה מעל: הכול עומד */
  paused: boolean
  ref: React.Ref<AreaHandle>
  /** השיעור שהילד עומד הכי קרוב אליו */
  onHere: (stationId: string) => void
  /** קרב נפתח או נסגר */
  onBusy: (busy: boolean) => void
  /** answers = קרב שלם שנגמר. בלעדיו: תחנה שאין לה עדיין שאלות, והמעבר נפתח. מחזיר כמה מטבעות נוספו */
  onPlayed: (stationId: string, level: Level, answers?: Answer[]) => Promise<number>
  /** קרב התחיל: מעכשיו המעבר פתוח, גם אם יוצאים באמצע */
  onSkipped: (stationId: string) => void
  onFound: OnFound
  /** המטמון הגיע לארנק */
  onLanded: (prize: Prize) => void
  /** קנייה בבית שבדרך */
  onShop: (a: { action: string; box?: string; slot?: string; take?: boolean }) => Promise<ShopReply | null>
  onExit: () => void
}) {
  const LP = useArt(), { look, coins } = shop
  const box = useRef<HTMLDivElement>(null), world = useRef<HTMLDivElement>(null), ground = useRef<HTMLDivElement>(null), things = useRef<HTMLDivElement>(null)
  const heroEl = useRef<HTMLDivElement>(null), aura = useRef<HTMLDivElement>(null), mark = useRef<HTMLDivElement>(null), exit = useRef<HTMLButtonElement>(null)
  const guards = useRef(new Map<string, HTMLButtonElement>())
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const [near, setNear] = useState<string | null>(null)
  /** דמות שאומרת עכשיו שהמעבר פתוח (אין לה שאלות, או שיצאו מהקרב שלה), או הילד (KID) שמצא מטמון */
  const [said, setSaid] = useState<{ id: string; text: string } | null>(null)
  const passed = useMemo(() => [...played, ...skipped], [played, skipped])
  /** הקרב הפתוח. הוא מכסה את האזור, והאזור נשאר מתחתיו ועומד: כך חוזרים בדיוק לאותו מקום */
  const [duel, setDuel] = useState<{ id: string; src: string } | null>(null)
  /** הבית שנכנסו אליו: החנות שלו פתוחה מעל הטיול. bought = הילד לבש משהו חדש */
  const [house, setHouse] = useState<House | null>(null)
  const counter = useRef<ShopHandle>(null), bought = useRef(false), leaving = useRef(false), houseEls = useRef(new Map<string, HTMLButtonElement>())
  /** מד הקסם (ה13). held = מה שהמד מראה עד שהניצוצות של הקרב מגיעים אליו */
  const { magic, onSolved, onVisited } = useMagic(childId), [held, setHeld] = useState<number | null>(null), meter = useRef<HTMLDivElement>(null)
  /** הקסמים שנלמדו במקדש (ה14): איתם הילד נלחם */
  const { spells, onLearned } = useSpells(childId)
  /** השאלות שכבר נספרו בקרב הזה, ואיזו קבוצת ניצוצות באוויר */
  const asked = useRef(new Set<string>()), flight = useRef(0)
  /** הקטע שהמקדש עומד בו. ה-ref נשאר גם כשהסצנה נבנית מחדש. visit = הילד בתוך המקדש */
  const [standing, setStanding] = useState<number | null>(null), templeAt = useRef<number | null>(null), [visit, setVisit] = useState<Site | null>(null), room = useRef<TempleHandle>(null)
  const fought = useRef(false), gaveUp = useRef(false)
  /** הדמות שהילד נפגש איתה ועוד עומד לידה: נגיעה בה לא פותחת שוב, עד שהתרחק וחזר (ה18). ref, כי הסצנה נבנית מחדש כשהגודל משתנה */
  const met = useRef<string | null>(null)
  const [full, setFull] = useState(false)
  /** נגיעה לפני שהסצנה מוכנה: מחכה לפריים הראשון */
  const early = useRef<{ x: number; y: number } | null>(null), wanted = useRef<string | null>(null)

  useLayoutEffect(() => {
    const el = box.current!
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const view = useMemo(() => (size?.w && size.h ? viewFor(size.w, size.h, window.innerWidth < 700, area.stations, turn, place) : null), [size, area, turn, place])

  // הקרב הוא צעד בהיסטוריה של הדפדפן, ולכן ״חזרה״ של הטלפון סוגרת אותו ולא את האזור. כל יציאה עוברת בו
  // הרמה נבחרת בתחילת הקרב, ולכן הוא מקבל את השיא ואת המטבעות של שלוש הרמות
  const duelSrc = (s: Station) => `/practices/wordduel.html?${new URLSearchParams({ childId, topicId: s.id, foe: s.character, bg: place.arena, best: LEVELS.map(l => best[s.id]?.[l - 1] ?? 0).join(), coins: LEVELS.map(duelCoins).join(), courseStage: '3', ...spellQuery(spells) })}`
  /** הילד הגיע לדמות: ישר לבחירת הרמה. תחנה שעוד אין לה שאלות פותחת את המעבר במשפט אחד */
  const onMeet = (id: string) => {
    const s = stations.find(s => s.id === id)!
    if (hasDuel(s)) { fought.current = gaveUp.current = false; flight.current++; setHeld(h => h ?? magic); window.history.pushState(null, ''); setDuel({ id, src: duelSrc(s) }); return }
    setSaid({ id, text: WORLD_UI.noDuel })
    if (!played.includes(id)) { onPlayed(id, 1); act.current?.cheer() }
  }
  /** הילד נכנס בדלת. החנות והמקדש הם צעד בהיסטוריה, כמו הקרב */
  const onEnter = (h: Site) => { bought.current = leaving.current = false; window.history.pushState(null, ''); if (h.id === TEMPLE_ID) setVisit(h); else setHouse(h as House) }
  useEffect(() => {
    if (!said) return
    const t = setTimeout(() => setSaid(null), said.id === KID ? 2400 : 4500)
    return () => clearTimeout(t)
  }, [said])

  const busy = !!duel || !!house || !!visit, stop = busy || paused
  const live = useRef({ full, duel, onSkipped, passed, skipped, stop, onExit, onHere, onMeet, onEnter, onFound, onLanded, look, magic, held })
  useLayoutEffect(() => { live.current = { full, duel, onSkipped, passed, skipped, stop, onExit, onHere, onMeet, onEnter, onFound, onLanded, look, magic, held } })
  // פריט חדש מהחנות: הדמות נבנית מחדש. השוואה לפי התוכן, כי השמירה מחזירה אובייקט חדש
  const dressed = JSON.stringify(look)
  /** המקום של הילד נשמר כשגודל החלון משתנה, והשטח איתו */
  const kept = useRef<{ field: Field; pos: P } | null>(null)
  /** המהירות במסך הרגיל, בפיקסלים לשנייה: slow = בתחילת הליכה, paces = בכל קטע. מסך מלא משתמש באותה מהירות */
  const tempo = useRef<{ slow: number; paces: number[] } | null>(null)
  /** בונה את העולם סביב המצלמה. נקרא בכל פריים */
  const follow = useRef<((camX: number) => void) | null>(null)
  const act = useRef<{ go: (id: string) => void; jump: (id: string) => void; portal: () => void; cheer: () => void; bye: (id: string) => void; visit: (id: string) => void; outside: (id: string) => void } | null>(null)

  // ---- הנוף: רק הפסים שליד המצלמה קיימים ----
  useLayoutEffect(() => {
    const host = things.current, land = ground.current
    if (!LP || !view || !host || !land) return
    const { scale, H, VW, field } = view, k = scale * Math.min(size!.w < 700 ? 1.5 : 2, window.devicePixelRatio || 1)
    const s = landscape(LP, field, H, place, k, turn + 1), last = Math.ceil(field.length / TILE) - 1
    land.style.background = s.ground
    const strips = new Map<number, HTMLCanvasElement[]>()
    let job: { i: number; part: ReturnType<typeof s.slice>; tile?: HTMLCanvasElement } | null = null
    /** בונה את פס i. until = מתי לעצור ולהמשיך בפריים הבא: תמונות חדשות, אחר כך הקרקע, ואחר כך מה שעומד עליה */
    const build = (i: number, until = Infinity) => {
      if (job?.i !== i) { if (job?.tile) release([job.tile]); job = { i, part: s.slice(i * TILE, (i + 1) * TILE) } }
      const { scene, pieces } = job.part
      if (!job.tile) {
        for (const t of [...scene.flat, ...scene.live]) if (t.pic && performance.now() > until) return
        const cv = job.tile = groundTile(scene, i * TILE, 0, TILE, H, k)
        cv.style.cssText = `position:absolute;top:0;left:${i * TILE * scale}px;width:${TILE * scale + .5}px;height:${H * scale}px`
        if (until < Infinity) return
      }
      const els = pieces.map(p => thingEl(p, scale, k))
      land.append(job.tile); host.append(...els)
      strips.set(i, [job.tile, ...els]); job = null
    }
    follow.current = camX => {
      const range = (more: number) => [Math.max(0, Math.floor((camX - more) / TILE)), Math.min(last, Math.floor((camX + VW + more) / TILE))]
      const [k0, k1] = range(VW * KEEP), [v0, v1] = range(120), [a0, a1] = range(VW * AHEAD)
      for (const [i, list] of strips) if (i < k0 || i > k1) { release(list); strips.delete(i); s.forget(k0 * TILE, (k1 + 1) * TILE) }
      let now = false
      for (let i = v0; i <= v1; i++) if (!strips.has(i)) { build(i); now = true }
      // הפס הקרוב ביותר שחסר, מעט בכל פריים
      for (let d = 1; !now && (v0 - d >= a0 || v1 + d <= a1); d++) for (const i of [v1 + d, v0 - d]) if (!now && i >= a0 && i <= a1 && !strips.has(i)) { build(i, performance.now() + 6); now = true }
    }
    return () => {
      follow.current = null
      if (job?.tile) release([job.tile])
      for (const list of strips.values()) release(list)
      s.clear()
    }
  }, [LP, view, size, place, turn])

  // ---- הדמויות, התנועה והמצלמה ----
  useLayoutEffect(() => {
    const el = heroEl.current, stage = box.current, layer = world.current
    if (!LP || !view || !el || !stage || !layer) return
    const { scale: sc, VW } = view, field: Field = { ...view.field, temple: view.field.plots.find(p => p.stretch === templeAt.current) }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const unit = heroScale(LP, HERO_H)
    let open = new Set(live.current.passed), openOf = live.current.passed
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
    const first = field.barriers.find(b => !open.has(b.id)) ?? field.barriers.find(b => live.current.skipped.includes(b.id))
    const pos: P = kept.current
      ? settle(field, open, carry(kept.current.field, field, kept.current.pos))
      : before(field, first ? field.barriers.indexOf(first) : 0, Math.max(190, field.step * .2))
    kept.current = { field, pos }
    if (!live.current.full || !tempo.current) {
      const paces = field.lengths.map(n => Math.max(SPEED, n / BETWEEN, field.step * 1.1 / BETWEEN))
      tempo.current = { slow: Math.max(165, Math.min(...paces) * .45) * sc, paces: paces.map(n => n * sc) }
    }
    const paces = tempo.current.paces.map(n => n / sc), slow = tempo.current.slow / sc
    /** gait = כמה מחזורים של הרגליים עברו */
    let speed = slow, gait = 0, side = 0
    let walking = false, face = .5, cheerUntil = 0, goal: Goal | null = null, held: { x: number; y: number } | null = null
    const mind = LP.mind({})
    const q = (n: number, s: number) => Math.round(n / s) * s
    const startHero = mount(el, p => LP.hero(live.current.look, { size: 100, ...p }), () => ({ idle: true }), (now: number, inp: any) => {
      const cheer = now < cheerUntil, p = mind(now, { ...inp, pose: cheer ? 'cheer' : undefined, rot: Math.max(-.6, Math.min(.6, face)) })
      if (walking) { const pose = speed > RUN ? 'run' : 'walk'; return { ...p, pose, expression: 'happy', rot: q(face, .25), t: gait % 1 * GAIT[pose].cycle } }
      return { ...p, rot: q(p.rot, .1) }
    })
    let stopHero: (() => void) | null = startHero()

    // ---- הדמויות: חיות רק כשהן על המסך ----
    const people = field.barriers.map(b => {
      const el = guards.current.get(b.id)!, station = stations.find(s => s.id === b.id)!
      const g = { b, el, p: guardAt(field, b, open.has(b.id)), waveUntil: 0, talkUntil: 0, stayUntil: 0, moving: false, stop: null as null | (() => void), start: null as null | (() => () => void), make: null as unknown as () => () => () => void }
      const input = () => {
        const dx = pos.x - g.p.x, dy = pos.y - g.p.y, close = Math.hypot(dx, dy) < NEAR * 1.5, now = performance.now()
        return {
          look: close ? [Math.max(-1, Math.min(1, dx / 90)), Math.max(-.6, Math.min(.6, dy / 160))] : null, idle: true,
          pose: g.moving ? 'walk' : now < g.waveUntil ? 'wave' : undefined, talking: now < g.talkUntil, rot: g.moving ? -.75 : dx < 0 ? -.35 : .35,
        }
      }
      at(el, g.p, liftAt(g.p))
      g.make = () => mount(el, p => LP.character(station.character, p), input, LP.mind({}))
      return g
    })
    const personOf = (id: string) => people.find(g => g.b.id === id)!

    // ---- מציאות: מה שמוסתר בעצמים שליד הדרך (lib/worlds/treasure.ts) ----
    let day = dayAt(), seen = searchedToday(childId), pauseUntil = 0, show: { el: HTMLElement; prize: Prize; timer: number } | null = null
    const spots = new Map<number, (Spot & { id: string; prize: Prize | null })[]>()
    /** המציאות של קטע אחד, מחושבות כשהילד נכנס אליו */
    const spotsAt = (x: number) => {
      const i = stretchAt(field, x)
      let list = spots.get(i)
      if (!list) spots.set(i, list = field.land[i].filter(s => s.id).map(s => ({ ...s, id: s.id!, prize: treasure(childId, area.id, s.id!, day) })))
      return list
    }
    const halo = aura.current!
    warmPrizes(LP)
    halo.style.setProperty('--top', el.style.getPropertyValue('--top'))
    /** המטמון עוזב את הראש: עף לארנק, או נספר מיד כשהאזור עוצר (קרב, חנות) */
    const send = (now = false) => {
      if (!show) return
      const { el, prize, timer } = show
      clearTimeout(timer); show = null
      flyToPurse(el, now || still || live.current.stop, () => { live.current.onLanded(prize); if (!now) sounds.land() })
    }
    const shake = (s: Spot) => { if (!still) rustle(LP, place, s, s.id ? things.current!.querySelector<HTMLElement>(`[data-find="${s.id}"]`) : null, things.current!, sc, depth(s.y) + 1) }
    const search = (id: string, x: number) => {
      if (dayAt() !== day) { day = dayAt(); seen = searchedToday(childId); spots.clear() }   // עבר חצות
      const spot = spotsAt(x).find(s => s.id === id)!, { prize } = spot, now = performance.now()
      shake(spot)
      if (seen.has(id) || !prize) sounds.rustle()
      if (seen.has(id)) return
      seen.add(id); markSearched(childId, [id])
      if (!prize) return
      send()
      const size = Math.max(34, PRIZE * sc), item = prizeEl(LP, prize, size), z = .9 + .2 * (pos.y - field.top) / (field.bottom - field.top)
      halo.append(item); halo.style.setProperty('--prize', size + 'px')
      if (!still) item.animate([
        { transform: `translate(${(spot.x - pos.x) * sc / z}px,${(spot.y - pos.y - tallOf(spot) * .6) * sc / z + size - parseFloat(halo.style.getPropertyValue('--top'))}px) scale(.3)` },
        { transform: `translate(${(spot.x - pos.x) * sc / z * .5}px,${-size * .9}px) scale(1.1)`, offset: .6, easing: 'ease-in-out' }, { transform: 'none' },
      ], { duration: 480, easing: 'ease-out' })
      show = { el: item, prize, timer: window.setTimeout(send, SHOW[prize]) }
      sounds[prize]()
      setSaid({ id: KID, text: WORLD_UI.found })
      cheerUntil = now + SHOW[prize]
      if (goal && !held) { pauseUntil = now + SHOW[prize]; face = .3 }   // בהליכה לבד עוצרים לשמוח, וממשיכים
      live.current.onFound(id, day, prize)
    }
    /** מה שנגעו בו באצבע: מציאה, ואם אין אז פרח או שיח שהוא רק נוף, שמתנער כמו עצם ריק. עצים ומבנים לא */
    const spotOn = (p: P): Spot | undefined => {
      const on = (s: Spot) => Math.abs(p.x - s.x) < Math.max(36, 24 / sc) && p.y < s.y + 16 && p.y > s.y - Math.max(tallOf(s) + 10, 40 / sc)
      return spotsAt(p.x).find(on) ?? lowAt(p.x).find(on)
    }
    const lowAt = (x: number) => field.land[stretchAt(field, x)].filter(s => tallOf(s) < LOW)
    /** בחצים, מפגש עם עצם הוא כמו לחיצה עליו: פעם אחת, ושוב רק אחרי שהתרחקו ממנו */
    let bumped = new Set<Spot>()
    const bump = () => {
      const by = (s: Spot) => Math.hypot(s.x - pos.x, (s.y - pos.y) * 1.2), close = lowAt(pos.x).filter(s => by(s) < TOUCH + 12)
      bumped = new Set(close.filter(s => bumped.has(s)))
      const s = close.find(s => by(s) < BUMP && !bumped.has(s))
      if (!s) return
      bumped.add(s)
      if (s.id) search(s.id, s.x); else { shake(s); sounds.rustle() }
    }

    // ---- הבתים ----
    const templeK = sc * Math.min(size!.w < 700 ? 1.5 : 2, window.devicePixelRatio || 1)
    const build = (t: Site, appear: boolean) => standTemple(LP, things.current!, t, sc, templeK, appear, still, () => { aura.current?.style.setProperty('--prize', '0px'); setSaid({ id: KID, text: WORLD_UI.templeHere }) })
    let temple = field.temple ? build(field.temple, false) : null, summonAt = performance.now() + 1200, lookUntil = 0
    const stand = (t: Site | undefined) => { field.temple = t; templeAt.current = t?.stretch ?? null; setStanding(templeAt.current) }
    if (!field.temple && templeAt.current !== null) stand(undefined)   // בגודל הזה אין שם מגרש: יופיע במקום אחר
    const vanish = () => { temple?.leave(); stand(undefined); magicSounds.leave(); summonAt = performance.now() + 2600 }
    /** אפשר להגיע לקטע בלי לעבור מחסום סגור */
    const reach = (i: number) => { const at = stretchAt(field, pos.x); return field.barriers.slice(Math.min(i, at), Math.max(i, at)).every(b => open.has(b.id)) }
    /** המד מלא: המקדש מופיע במגרש הקרוב שאפשר להגיע אליו, ועדיף קדימה */
    const summon = (now: number) => {
      const far = (p: Site) => Math.abs(p.x - pos.x) + (p.x < pos.x ? 160 : 0)
      const spot = field.plots.filter(p => reach(p.stretch) && !(pos.x > p.box.x0 - 40 && pos.x < p.box.x1 + 40 && pos.y > p.y - TEMPLE.tall && pos.y < p.y + 40)).sort((a, b) => far(a) - far(b))[0]
      summonAt = now + 1000
      if (!spot) return
      temple?.drop(); stand(spot); temple = build(spot, true); magicSounds.appear()
      Object.assign(pos, settle(field, open, pos))   // לא ננעלים בין המקדש לעצים
      lookUntil = now + LOOK; face = spot.x > pos.x ? .8 : -.8
    }

    /** entering = הדלת נפתחת והילד נכנס. away = התרחק מהדלת שיצא ממנה, ולכן התקרבות אליה היא שוב כניסה */
    let entering: { h: Site; t0: number } | null = null, away = true
    for (const h of field.houses) doorEl(LP, houseEls.current.get(h.id)!.querySelector<HTMLElement>('.a-door')!, sc)
    const atDoor = (p: P) => solids(field).find(h => Math.hypot(p.x - h.door.x, p.y - h.door.y) < DOORWAY)
    const enter = (h: Site) => {
      goal = null; held = null; cheerUntil = 0
      entering = { h, t0: performance.now() - (still ? OPENS + STEPS : 0) }
      houseEls.current.get(h.id)?.toggleAttribute('data-open', true)
      if (h.id !== TEMPLE_ID) sounds.door()
    }
    const visit = (id: string) => { const h = solids(field).find(h => h.id === id); if (!entering && h) goTo(h.door, () => { if (h.id !== TEMPLE_ID || field.temple === h) enter(h) }) }
    /** יצאו מהחנות או מהמקדש: עומדים מול הדלת עם הפנים לשביל */
    const outside = (id: string) => {
      entering = null; away = false; el.style.opacity = ''
      const h = solids(field).find(h => h.id === id)
      if (!h) return
      const to = roadOf(field, h.stretch).reduce((a, p) => (Math.hypot(p.x - h.door.x, p.y - h.door.y) < Math.hypot(a.x - h.door.x, a.y - h.door.y) ? p : a))
      pos.x = h.door.x; pos.y = h.door.y; face = Math.max(-.7, Math.min(.7, (to.x - pos.x) / 90))
      houseEls.current.get(id)?.removeAttribute('data-open')
    }

    // ---- לאן הולכים ----
    const meet = (b: Barrier) => {
      const g = personOf(b.id)
      face = g.p.x > pos.x ? .8 : -.8
      g.talkUntil = performance.now() + 2600
      goal = null; held = null; met.current = b.id
      live.current.onMeet(b.id)
    }
    const goTo = (to: P, then?: () => void) => {
      const r = route(field, open, pos, to)
      // מחסום סגור בדרך: הולכים עד הדמות, וזה מפגש
      goal = { path: r.path, then: r.blocked ? () => meet(r.blocked!) : then }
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
      goal = null; held = null; cheerUntil = 0; entering = null; el.style.opacity = ''
      pos.x = to.x; pos.y = to.y; face = .8
      camX = clampCam(pos.x)
      ring(pos); g.waveUntil = performance.now() + 1700
      g.el.focus({ preventScroll: true })
      lookUntil = 0
      if (field.temple && !reach(field.temple.stretch)) vanish()   // המקדש הולך עם הילד: יופיע שוב לידו
    }
    act.current = { go: id => { if (!entering) goMeet(id) }, jump, visit, outside, portal: () => { if (entering) return; goTo(field.portal); goal!.portal = true }, cheer: () => { cheerUntil = performance.now() + 1500 },
      // יצאו מהקרב: הדמות מדברת, אחרי חצי שנייה זזה הצידה (שיראו אותה זזה), ומנופפת כשהיא מגיעה
      bye: id => { const g = personOf(id), now = performance.now(); g.stayUntil = now + 500; g.talkUntil = now + 2600; g.waveUntil = now + 4000 } }

    // מי שעובר ב-Tab בין הדמויות: המצלמה מראה את מי שבפוקוס. רק Tab, כי כפתור שלחצו עליו נשאר בפוקוס, והחצים היו מחזירים אליו את המצלמה (ה17)
    let peek: Element | null = null, tabbed = false
    const onTab = (e: Event) => { tabbed = (e as KeyboardEvent).key === 'Tab' }
    const onFocus = (e: FocusEvent) => { peek = tabbed ? e.target as Element : null }
    const onBlur = () => { peek = null }
    window.addEventListener('keydown', onTab, true); window.addEventListener('pointerdown', onTab, true)
    layer.addEventListener('focusin', onFocus); layer.addEventListener('focusout', onBlur)

    const down = new Set<string>()
    const onKey = (e: KeyboardEvent) => {
      // בתוך רשימת השיעורים החצים גוללים אותה
      if (!KEYS[e.key] || live.current.stop || (e.type === 'keydown' && (e.target as HTMLElement).closest?.('.w-topics'))) return
      if (e.type === 'keyup') { down.delete(e.key); return }
      if (e.ctrlKey || e.altKey || e.metaKey) return
      e.preventDefault(); down.add(e.key); goal = null; held = null
    }
    const drop = () => { down.clear(); held = null }
    const isUi = (t: EventTarget | null) => !!(t as HTMLElement).closest('button')
    const onDown = (e: PointerEvent) => {
      if (isUi(e.target) || e.button || entering) return
      stage.setPointerCapture(e.pointerId)
      held = { x: e.clientX, y: e.clientY }
      const p = aim(), home = atDoor(p), s = spotOn(p)
      pauseUntil = 0
      if (home) { held = null; visit(home.id); ring(p); return }
      if (!s) { goTo(p); ring(p); return }
      held = null
      goTo(findSpot(s, pos), () => { face = pos.x > s.x ? -.8 : .8; if (s.id) search(s.id, s.x); else { shake(s); sounds.rustle() } }); ring(s)
      if (goal?.then) goal.find = s.id
    }
    const onMove = (e: PointerEvent) => { if (held) held = { x: e.clientX, y: e.clientY } }
    const onUp = () => { held = null }
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey); window.addEventListener('blur', drop)
    stage.addEventListener('pointerdown', onDown); stage.addEventListener('pointermove', onMove)
    stage.addEventListener('pointerup', onUp); stage.addEventListener('pointercancel', onUp)

    // ---- המצלמה ----
    const clampCam = (x: number) => Math.max(0, Math.min(field.length - VW, x - VW / 2))
    let camX = clampCam(pos.x)
    const aim = (): P => { const r = stage.getBoundingClientRect(); return { x: (held!.x - r.left) / sc + camX, y: (held!.y - r.top) / sc } }

    let raf = 0, last = performance.now(), heldAt = last, stepN = 0, nearNow: string | null = null, hereNow = '', left = false, hopped = 0
    const heroBody = el.querySelector<HTMLElement>('.a-body')!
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
      if (live.current.passed !== openOf) { openOf = live.current.passed; open = new Set(openOf) }

      // הילד: חצים, או הדרך אל הנקודה שנבחרה. אצבע שנשארת על המסך מובילה אותו
      const arrows = { x: 0, y: 0 }
      if (!entering) for (const key of down) { arrows.x += KEYS[key].x; arrows.y += KEYS[key].y }
      if (held && now - heldAt > 120 && !goal?.then) { heldAt = now; const p = aim(); if (Math.hypot(p.x - pos.x, p.y - pos.y) > 24) goTo(p) }
      let dir = arrows, stepLen = speed * dt, p = pos, stuck = false
      if (!arrows.x && !arrows.y && goal && now >= pauseUntil) {
        // לאורך הנקודות של הדרך, כמה שמספיקים בפריים אחד
        let left = stepLen
        while (goal.path.length && left > 0) {
          const to = goal.path[0], d = Math.hypot(to.x - p.x, to.y - p.y), m = Math.min(left, d)
          if (d < .01) { goal.path.shift(); continue }   // עד הנקודה בדיוק: מי שמקצר פינה של עץ נתקע בו
          const q = walk(field, open, p, (to.x - p.x) / d * m, (to.y - p.y) / d * m)
          left -= m
          if (Math.hypot(q.x - p.x, q.y - p.y) < m * .2) { stuck = true; dir = { x: to.x - p.x, y: to.y - p.y }; break }
          p = q; dir = { x: p.x - pos.x, y: p.y - pos.y }
        }
        stepLen -= left
        if (!goal.path.length && p === pos) { const done = goal.then; goal = null; done?.() }
      }
      const len = Math.hypot(dir.x, dir.y)
      walking = false
      if (len) {
        if (dir === arrows) ({ p, side } = stroll(field, open, pos, dir.x / len * stepLen, dir.y / len * stepLen, side))
        const moved = Math.hypot(p.x - pos.x, p.y - pos.y)
        // אחרי מעבר הדרך יכולה לחזור צעד קטן אחורה. זו לא חסימה, וההליכה נמשכת
        walking = moved > stepLen * .2 || (dir !== arrows && !stuck)
        if (walking) {
          face = turnTo(face, facing(p.x - pos.x, p.y - pos.y), dt); pos.x = p.x; pos.y = p.y; cheerUntil = 0
          gait += Math.min(CADENCE * dt, moved / GAIT[speed > RUN ? 'run' : 'walk'].stride)
          const pace = paces[stretchAt(field, pos.x)], more = pace * 1.4 * dt
          speed = Math.max(speed - more, Math.min(pace, speed + more))
          const n = Math.floor(gait * 2)
          if (n !== stepN) { stepN = n; footstep(n) }
        } else {
          goal = null
          const g = people.find(g => !open.has(g.b.id) && dir.x * (g.b.x - pos.x) > 0 && Math.abs(g.b.x - pos.x) < 100)   // נתקעו במחסום סגור עם החצים
          if (g && now > g.waveUntil + 800) g.waveUntil = now + 1700
        }
      }
      // נגיעה בדמות, בחצים או בדרך למקום אחר, פותחת את הקרב. רק מי שהולך לקראתה, ולכן קפיצה מהכרטיס או צעד ממנה לא פותחים
      if (met.current) { const { p } = personOf(met.current); if (Math.hypot(p.x - pos.x, p.y - pos.y) > NEAR) met.current = null }
      if (len && !entering) {
        const g = people.find(g => g.b.id !== met.current && dir.x * (g.p.x - pos.x) + dir.y * (g.p.y - pos.y) > 0 && touches(g.b, open.has(g.b.id), g.p, pos))
        if (g) meet(g.b)
      }
      if (!entering) {
        const home = atDoor(pos)
        if (home && away && len && dir === arrows) enter(home)
        else if (!away && !solids(field).some(h => Math.hypot(pos.x - h.door.x, pos.y - h.door.y) < AWAY)) away = true
      }
      // הדלת נפתחת, והילד נכנס דרכה ונעלם
      const inside = entering ? Math.min(1, Math.max(0, (now - entering.t0 - OPENS) / STEPS)) : 0
      if (entering) {
        walking = inside > 0; face = Math.PI
        gait += walking ? dt * 1.6 : 0
        el.style.opacity = String(Math.min(1, (1 - inside) * 2.5))
        if (inside === 1) { const { h } = entering; entering = null; walking = false; send(true); live.current.onEnter(h); return }
      }
      if (!walking) speed = slow
      else for (const s of spotsAt(pos.x)) if (Math.hypot(s.x - pos.x, (s.y - pos.y) * 1.2) < TOUCH && !seen.has(s.id) && goal?.find !== s.id) { search(s.id, s.x); bumped.add(field.land[stretchAt(field, s.x)].find(l => l.id === s.id)!); break }
      if (walking && dir === arrows) bump()
      at(el, pos, liftAt(pos) + inside * (entering?.h.id === TEMPLE_ID ? CLIMB : 26))
      halo.style.transform = el.style.transform
      const hop = walking && speed > RUN && !still ? Math.abs(Math.sin(gait * 2 * Math.PI)) * HOP : 0
      if (hop !== hopped) { hopped = hop; heroBody.style.transform = `translateY(${(-hop * sc).toFixed(1)}px)` }
      if (!left && Math.hypot(pos.x - field.portal.x, (pos.y - field.portal.y) * 1.6) < 34) { left = true; live.current.onExit(); return }

      exit.current?.toggleAttribute('data-open', !!goal?.portal || peek === exit.current || Math.hypot(pos.x - field.portal.x, pos.y - field.portal.y) < REVEAL)   // לא נראה עד שמתקרבים, לוחצים עליו או מגיעים אליו ב-Tab

      // המצלמה. מעבר במקלדת בין הדמויות: המצלמה מראה את מי שבפוקוס, עד שהילד הולך
      if (len || entering) peek = null
      const focus = peek
      if (len || entering) lookUntil = Math.min(lookUntil, now)
      const shown = field.temple && now < lookUntil ? field.temple.x : null
      const camAt = shown !== null ? shown : focus ? people.find(g => g.el === focus)?.p.x ?? solids(field).find(h => houseEls.current.get(h.id) === focus)?.x ?? field.portal.x : pos.x
      const way = clampCam(camAt) - camX
      camX += way * (still || (Math.abs(way) > VW && now > lookUntil + 1500) ? 1 : 1 - Math.exp(-dt * 7))   // רחוק ממסך שלם: קופצים, ולא בונים את כל הדרך
      follow.current?.(camX)
      layer.style.transform = `translate3d(${(-camX * sc).toFixed(2)}px,0,0)`

      // הדמויות
      let best = NEAR, id: string | null = null, closest = Infinity, here = ''
      for (const g of people) {
        const to = now < g.stayUntil ? g.p : guardAt(field, g.b, open.has(g.b.id)), dx = to.x - g.p.x, dy = to.y - g.p.y, d = Math.hypot(dx, dy)
        g.moving = d > .5
        if (g.moving) { const m = still ? d : Math.min(d, SPEED * .6 * dt); g.p = { x: g.p.x + dx / d * m, y: g.p.y + dy / d * m }; at(g.el, g.p, liftAt(g.p)) }
        const off = Math.abs(g.p.x - camX - VW / 2) - VW / 2, seen = off < 90
        if (seen && !g.stop) g.stop = (g.start ??= g.make())()
        else if (!seen && g.stop) { g.stop(); g.stop = null }
        if (off > VW && g.start) { g.start = null; release(g.el.querySelectorAll('canvas')) }
        const far = Math.hypot(g.p.x - pos.x, g.p.y - pos.y)
        if (far < best) { best = far; id = g.b.id }
        if (far < closest) { closest = far; here = g.b.id }
      }
      // המקדש: מופיע כשהמד מלא והילד עומד, ומתפרק אחרי הביקור
      const { magic, held: showing } = live.current
      if (field.temple && magic < FILL) vanish()
      else if (!field.temple && magic >= FILL && showing === null && now > summonAt && !len && !goal && !held && !entering) summon(now)
      if (id !== nearNow) { nearNow = id; setNear(id) }
      if (here !== hereNow) { hereNow = here; live.current.onHere(here) }
      if (wanted.current) { jump(wanted.current); wanted.current = null }
      if (early.current) {
        const { x, y } = early.current, hit = document.elementFromPoint(x, y)?.closest<HTMLElement>('.a-guard,.a-portal,.a-house')
        early.current = null
        if (hit) hit.click()
        else { held = { x, y }; goTo(aim()); held = null }
      }
    }
    layer.style.transform = `translate3d(${(-camX * sc).toFixed(2)}px,0,0)`
    follow.current?.(camX)
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf); send(true); temple?.drop(); forgetTemple(); stopHero?.(); people.forEach(g => g.stop?.()); act.current = null
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); window.removeEventListener('blur', drop)
      window.removeEventListener('keydown', onTab, true); window.removeEventListener('pointerdown', onTab, true)
      layer.removeEventListener('focusin', onFocus); layer.removeEventListener('focusout', onBlur)
      stage.removeEventListener('pointerdown', onDown); stage.removeEventListener('pointermove', onMove)
      stage.removeEventListener('pointerup', onUp); stage.removeEventListener('pointercancel', onUp)
    }
  }, [LP, view, size, stations, dressed, place, childId, area, turn])

  useImperativeHandle(ref, () => ({
    jump: id => { counter.current?.close(); room.current?.close(); if (live.current.duel) window.history.back(); if (act.current) act.current.jump(id); else wanted.current = id },
    leaveHouse: () => { counter.current?.close(); room.current?.close() },
  }), [])

  // כל יציאה מהחנות ומהמקדש עוברת ב״חזרה״ של הדפדפן. מי שלחץ ״חזרה״ בעצמו: המקום נסגר כאילו לחץ על ה-X.
  // הביקור במקדש מנוצל כשבוחרים קסם. מי שיצא בלי לבחור: המקדש נשאר עומד ומחכה לו
  const inside: Site | null = house ?? visit
  const depart = (id: string) => { leaving.current = true; act.current?.outside(id) }
  const leaveHouse = () => { if (!leaving.current) { depart(inside!.id); window.history.back() } }
  useEffect(() => {
    if (!inside) return
    const onPop = () => {
      if (!leaving.current) { depart(inside.id); counter.current?.close() }
      if (document.activeElement === document.body || document.activeElement?.closest('.s-shop,.t-room')) requestAnimationFrame(() => houseEls.current.get(inside.id)?.focus({ preventScroll: true }))
      setHouse(null); setVisit(null)
      if (bought.current) act.current?.cheer()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [inside])

  /** חזרו מהקרב: ניצוצות עפים מהילד למד, והוא עולה כשהם מגיעים */
  const gain = () => {
    const { magic, held } = live.current, had = held ?? magic, n = Math.min(SPARKS, magic - had), mine = ++flight.current
    if (n <= 0 || !LP || !meter.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setHeld(null); return }
    setTimeout(() => {
      if (mine !== flight.current || !heroEl.current || !meter.current) return
      flyToMeter(LP, heroEl.current.querySelector('.a-body')!.getBoundingClientRect(), meter.current.querySelector('.a-orb')!.getBoundingClientRect(), n, i => {
        if (mine !== flight.current) return
        magicSounds.drop(i)
        setHeld(i === n - 1 ? null : had + Math.round((magic - had) * (i + 1) / n))
      })
    }, 450)
  }
  const leaveDuel = () => window.history.back()
  useEffect(() => {
    if (!duel) return
    const onPop = () => {
      setDuel(null); gain()
      if (fought.current) act.current?.cheer()
      else if (!live.current.passed.includes(duel.id)) { gaveUp.current = true; live.current.onSkipped(duel.id) }   // יצא בלי לבחור רמה: גם זה דילוג
      if (!fought.current && gaveUp.current) { act.current?.bye(duel.id); setSaid({ id: duel.id, text: WORLD_UI.stepAside }) }
      requestAnimationFrame(() => guards.current.get(duel.id)?.focus({ preventScroll: true }))   // אחרי שהסצנה כבר לא inert
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [duel])   // eslint-disable-line react-hooks/exhaustive-deps -- gain קורא רק refs
  useEffect(() => { onBusy(busy) }, [busy, onBusy])
  useEffect(warmSound, [])

  // ---- מסך מלא: כמו במשחקי הקורס. אמיתי איפה שאפשר, ובאייפון שכבה על כל המסך ----
  // מבקשים על כל הדף ולא על הסצנה, כי הקרב נפתח לידה, באותו גודל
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

  // ליד דמות: הקרב שלה מתחיל לרדת ברקע
  const beside = stations.find(s => s.id === near), ahead = beside && hasDuel(beside) ? duelSrc(beside) : null
  useEffect(() => { if (ahead) prefetch([ahead, ...PRACTICE_ASSETS, '/practices/kidodo-spells.js']) }, [ahead])

  return (
    <>
      <div className="a-stage" ref={box} dir="ltr" data-full={full || undefined} inert={!!inside || !!duel} onPointerDown={e => { if (!act.current) early.current = { x: e.clientX, y: e.clientY } }}>
        <button type="button" className="press c-practice-corner a-full" aria-label={full ? WORLD_UI.shrink : WORLD_UI.enlarge} title={full ? WORLD_UI.shrink : WORLD_UI.enlarge} onClick={toggleFull}>
          {full ? <ShrinkIcon /> : <EnlargeIcon />}
        </button>
        <button type="button" className="press c-practice-corner a-map" aria-label={WORLD_UI.back} title={WORLD_UI.back} onClick={onExit}><MapIcon /></button>
        {full && <div className="a-purse"><CoinPill coins={coins} id="c-coins-full" /></div>}
        {LP && size && <MagicMeter ref={meter} LP={LP} n={held ?? magic} tall={size.w < WIDE && size.h >= LOWEST} long={Math.min(210, Math.round(size.w * .34))} onTemple={standing === null ? undefined : () => act.current?.visit(TEMPLE_ID)} />}
        <div className="a-world" ref={world} style={postVars(LP)}>
          <div ref={ground} className="a-ground" style={view ? { width: view.field.length * view.scale, height: view.H * view.scale } : undefined} aria-hidden />
          <div ref={mark} className="a-mark" aria-hidden />
          <div className="a-live">
            <div ref={things} aria-hidden />
            {LP && stations.map((s, i) => (
              <button key={s.id} type="button" className="a-guard" data-near={near === s.id || undefined} data-played={played.includes(s.id) || undefined} data-skipped={skipped.includes(s.id) || undefined}
                ref={el => { if (el) guards.current.set(s.id, el); else guards.current.delete(s.id) }}
                aria-label={played.includes(s.id) ? `${s.name}, ${WORLD_UI.played}` : skipped.includes(s.id) ? `${s.name}, ${WORLD_UI.skipped}` : s.name} onClick={() => act.current?.go(s.id)}>
                <svg className="a-shadow" aria-hidden />
                {said?.id === s.id && <span className="a-say" dir="rtl">{said.text}</span>}
                <span className="w-board a-sign" hidden={said?.id === s.id} dir="rtl"><span className="a-no">{i + 1}</span><span className="a-name">{s.name}{topStars(best, s.id) > 0 && <StarRow n={topStars(best, s.id)} />}</span>
                  {played.includes(s.id) && <i><svg viewBox="0 0 20 20" aria-hidden><path d="M5.5 10.3l3 3 6-6.3" /></svg></i>}
                  {skipped.includes(s.id) && <i data-back><Back /></i>}</span>
                <span className="a-body" data-lp="" />
              </button>
            ))}
            {view && LP && (
              <button type="button" ref={exit} className="a-portal" aria-label={WORLD_UI.portal} onClick={() => act.current?.portal()}
                style={{ left: view.field.portal.x * view.scale, top: view.field.portal.y * view.scale, width: Math.max(56, 92 * view.scale), zIndex: depth(view.field.portal.y) }}><Vortex /></button>
            )}
            {view && LP && view.field.houses.map(h => (
              <button key={h.id} type="button" className="a-house" aria-label={houseShop(h.slot).name} title={houseShop(h.slot).name} onClick={() => act.current?.visit(h.id)}
                ref={el => { if (el) houseEls.current.set(h.id, el); else houseEls.current.delete(h.id) }}
                style={{ left: h.x * view.scale, top: h.y * view.scale, zIndex: depth(h.y) + 1, '--sc': view.scale } as React.CSSProperties}>
                <span className="a-door" /><span className="a-tag" style={{ left: HANG.x * view.scale, top: HANG.y * view.scale }}><HouseIcon shop={houseShop(h.slot)} /></span>
              </button>
            ))}
            {view && LP && view.field.plots.filter(p => p.stretch === standing).map(p => (
              <button key={p.id} type="button" className="a-house a-temple" aria-label={WORLD_UI.temple} title={WORLD_UI.temple} onClick={() => act.current?.visit(p.id)}
                ref={el => { if (el) houseEls.current.set(p.id, el); else houseEls.current.delete(p.id) }}
                style={{ left: p.x * view.scale, top: p.y * view.scale, zIndex: depth(p.y) + 1, '--sc': view.scale } as React.CSSProperties} />
            ))}
            <div ref={heroEl} className="a-kid" aria-hidden><svg className="a-shadow" /><div className="a-body" data-lp="" /></div>
            <div ref={aura} className="a-aura" aria-hidden>{said?.id === KID && <span className="a-say" dir="rtl">{said.text}</span>}</div>
          </div>
        </div>
        <p className="sr-only" dir="rtl" aria-live="polite">{said?.text}</p>
      </div>
      {duel && <PracticeStage key={duel.src} src={duel.src} full={{ on: full, label: full ? WORLD_UI.shrink : WORLD_UI.enlarge, toggle: toggleFull }} paused={paused} autoPlay bg="#DFF3FF" enlargeLabel={fill(WORLD_UI.duelOf, { name: stations.find(s => s.id === duel.id)!.name })} startLabel={WORLD_UI.duel}
        onAnswer={(ok, id) => { if (ok && id && !asked.current.has(id)) { asked.current.add(id); onSolved() } }}
        onStarted={() => { asked.current.clear(); if (!passed.includes(duel.id)) { gaveUp.current = true; onSkipped(duel.id) } }}
        onComplete={(_passed, r) => { fought.current = true; return onPlayed(duel.id, r!.level!, r!.asked) }} onNext={leaveDuel} onExit={leaveDuel} />}
      {visit && LP && <Temple ref={room} LP={LP} look={look} spells={spells} onLearned={(kind, id) => { onLearned(kind, id); onVisited() }} onLeave={leaveHouse} />}
      {house && <Shop ref={counter} shop={shop} only={house.slot} onClose={leaveHouse} onAction={a => { if (a.action === 'decide' && a.take) bought.current = true; return onShop(a) }} />}
    </>
  )
}

/** מפה מקופלת לשלושה */
const MapIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 4L3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20" /></svg>

/** פונים בהדרגה, מהצד הקצר, כדי שהדמות לא תקפוץ מזווית לזווית בעיקול */
function turnTo(from: number, to: number, dt: number) {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)), a = from + d * (1 - Math.exp(-dt * 14))
  return Math.atan2(Math.sin(a), Math.cos(a))
}

/** הזווית של הדמות לכיוון ההליכה. הצידה עד 1.2 (מעבר לזה הפנים נעלמות), ולמעלה עם הגב אלינו */
function facing(dx: number, dy: number) {
  const a = Math.atan2(dx, dy / Math.sin(TILT)), n = Math.abs(a)
  return Math.abs(dy) < Math.abs(dx) * .45 ? Math.sign(dx) * 1.2 : n > 1.2 && dy > 0 ? Math.sign(a) * 1.2 : a
}
