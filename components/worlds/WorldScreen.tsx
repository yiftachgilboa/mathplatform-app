'use client'
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import type { ShopState } from '@/lib/shop/config'
import { shareLook, type ShopReply } from '@/lib/shop/client'
import { WORLD_UI, stationsOf, type Answer, type Area, type Level, type Progress, type World } from '@/lib/worlds/content'
import { placeOf } from '@/lib/worlds/places'
import { WORTH, type Prize } from '@/lib/worlds/treasure'
import { leaveWorlds } from '@/lib/worlds/wayBack'
import { useIdleAct } from '@/components/course/Hero'
import { HeroCard, HeroStrip, useHeroPose } from '@/components/course/HeroCard'
import Shop from '@/components/course/Shop'
import SignOutIconButton from '@/components/course/SignOutIconButton'
import { AreaCard, GradeCard } from './AreaCard'
import AreaScene, { type AreaHandle, type OnFound } from './AreaScene'
import { useFullScreen } from './FullScreen'
import GradeMap, { type MapHandle, type MapSpot } from './GradeMap'
import WorldNav, { type WorldLinks } from './WorldNav'
import './worlds.css'

/**
 * מסך הכיתה: המפה משמאל, כרטיס הילד מימין ומתחתיו רשימת כל הנושאים.
 * בתוך אזור הטיול (AreaScene) בא במקום המפה, והרשימה היא של השיעורים שלו.
 * למעלה הסרגל (WorldNav): כיתה, קורס ומסך הורה. טלפון: פס עליון (דמות, מטבעות, חנות, תפריט), המפה, והרשימה נפתחת מכרטיס בתחתית.
 */
export default function WorldScreen({ world, childId, childName, best, played, skipped, open, lastArea, shop: wallet, links, signOutTo, quietMap, onPlayed, onSkipped, onFound, onShop, onGrade, onStart, onExit }: Progress & {
  world: World
  childId: string
  childName: string
  /** האזור שנמצאים בתוכו. בלעדיו: המפה */
  open?: Area
  /** האזור האחרון ששיחקו בו: המפה נפתחת עליו, והדמות עומדת לידו */
  lastArea?: string
  shop: ShopState
  /** הקורס ומסך ההורה */
  links: WorldLinks
  /** מסך הכניסה שמגיעים אליו ביציאה */
  signOutTo?: string
  /** מפת הנושאים השקטה, לבדיקה */
  quietMap?: boolean
  onPlayed: (stationId: string, level: Level, answers?: Answer[]) => Promise<number>
  /** קרב התחיל: מעכשיו המעבר פתוח, גם אם יוצאים באמצע */
  onSkipped: (stationId: string) => void
  onFound: OnFound
  onShop: (a: { action: string; box?: string; slot?: string; take?: boolean }) => Promise<ShopReply | null>
  /** replace: הכניסה הנוכחית בהיסטוריה מתחלפת, במקום להוסיף אחת */
  onGrade: (grade: number, replace: boolean) => void
  onStart: (areaId: string) => void
  onExit: () => void
}) {
  const { areas } = world, home = Math.max(0, areas.findIndex(a => a.id === lastArea))
  const [selected, setSelected] = useState(home)
  const [here, setHere] = useState<string>()
  const [busy, setBusy] = useState(false)
  const scene = useRef<AreaHandle>(null), map = useRef<MapHandle>(null), spot = useRef<MapSpot | null>(null)
  const stage = useRef<HTMLElement>(null), { full, toggle } = useFullScreen(stage)
  if (open && areas[selected] !== open) setSelected(home)   // ״קדימה״ של הדפדפן נכנס לאזור שלא נבחר במפה
  const stations = useMemo(() => (open ? stationsOf(world, open) : []), [world, open])
  const [shopOpen, setShopOpen] = useState(false)
  const [happy, setHappy] = useState(0)
  /** מטבעות שנמצאו ועוד באוויר: המספר על הכרטיס עולה רק כשהם נוחתים */
  const [flying, setFlying] = useState(0)
  const shop = useMemo(() => ({ ...wallet, coins: wallet.coins - flying }), [wallet, flying])
  // יחד, באותו רינדור: אחרת המספר עולה לרגע וחוזר
  const find = useCallback<OnFound>((id, day, prize) => flushSync(() => { setFlying(n => n + WORTH[prize]); onFound(id, day, prize) }), [onFound])
  const land = useCallback((prize: Prize) => { setFlying(n => n - WORTH[prize]); setHappy(n => n + 1) }, [])
  const mood = useHeroPose(happy), idle = useIdleAct(!mood && !shopOpen && !busy)

  useLayoutEffect(() => { shareLook(childId, shop.look) }, [childId, shop.look])
  const closeShop = useCallback(() => { setShopOpen(false); setHappy(n => n + 1) }, [])

  const hero = { shop, act: mood ?? idle, calm: shopOpen || busy, onShop: () => { scene.current?.leaveHouse(); setShopOpen(true) }, onHero: () => setHappy(n => n + 1) }
  // בית ומקדש הם צעד בהיסטוריה. מי שעובר מסך מתוכם מחליף את הצעד הזה, ו״חזרה״ מביאה ישר לשביל
  const leave = (e: MouseEvent<HTMLAnchorElement>) => {
    leaveWorlds(childId)
    if (!busy || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault(); window.location.replace(e.currentTarget.href)
  }

  return (
    <div className="ui-lp w-screen" data-area={open?.id} data-full={!!full || undefined}>
      <header className="c-header" data-strip>
        <HeroStrip {...hero} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo" src="/course/blocki-logo.svg" alt="blocki" />
        <WorldNav grade={world.grade} links={links} onGrade={g => onGrade(g, busy)} onLeave={leave} />
        <SignOutIconButton label={WORLD_UI.logout} size={44} to={signOutTo} />
      </header>
      <div className="c-wrap m-wrap">
        <div className="c-side">
          <HeroCard {...hero}>
            <p className="w-name">{childName}</p>
          </HeroCard>
          {open
            ? <AreaCard key={open.id} world={world} area={open} number={areas.indexOf(open) + 1} best={best} played={played} skipped={skipped} here={here} onGo={id => scene.current?.jump(id)} />
            : <GradeCard world={world} played={played} here={areas[selected].id} onGo={id => map.current?.go(areas.findIndex(a => a.id === id))} />}
        </div>
        <main className="c-main">
          <section ref={stage} className="c-stage m-stage w-stage">
            {open
              ? <AreaScene key={open.id} ref={scene} area={open} stations={stations} turn={areas.indexOf(open)} place={placeOf(world.places, areas.indexOf(open))} childId={childId} shop={shop} best={best} played={played} skipped={skipped}
                  paused={shopOpen} full={full} onFull={toggle} onHere={setHere} onBusy={setBusy} onPlayed={onPlayed} onSkipped={onSkipped} onFound={find} onLanded={land} onShop={onShop} onExit={onExit} />
              : <GradeMap ref={map} full={!!full} onFull={toggle} world={world} selected={selected} played={played} isNew={!played.length && !skipped.length} look={shop.look} calm={shopOpen} quiet={quietMap} spot={spot} onSelect={setSelected} onEnter={i => onStart(areas[i].id)} />}
          </section>
        </main>
      </div>
      {shopOpen && <Shop shop={shop} onAction={onShop} onClose={closeShop} />}
    </div>
  )
}
