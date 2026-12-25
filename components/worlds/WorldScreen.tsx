'use client'
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { fill } from '@/lib/course/content'
import type { ShopState } from '@/lib/shop/config'
import { shareLook, type ShopReply } from '@/lib/shop/client'
import { WORLD_UI, gradeLetter, stationsOf, type Answer, type Area, type Level, type Progress, type World } from '@/lib/worlds/content'
import { placeOf } from '@/lib/worlds/places'
import { WORTH, type Prize } from '@/lib/worlds/treasure'
import { useIdleAct } from '@/components/course/Hero'
import { HeroCard, HeroStrip, useHeroPose } from '@/components/course/HeroCard'
import Shop from '@/components/course/Shop'
import SignOutIconButton from '@/components/course/SignOutIconButton'
import AreaCard from './AreaCard'
import AreaScene, { type AreaHandle, type OnFound } from './AreaScene'
import GradeMap, { type MapSpot } from './GradeMap'
import GradePicker from './GradePicker'
import './worlds.css'

/**
 * מסך הכיתה: המפה משמאל, כרטיס הילד מימין ומתחתיו כרטיס המידע של האזור שנבחר.
 * בתוך אזור הטיול (AreaScene) בא במקום המפה, והכרטיסים נשארים.
 * טלפון: פס עליון (דמות, מטבעות, חנות, כיתה), המפה, וכרטיס המידע בתחתית.
 */
export default function WorldScreen({ world, childId, childName, best, played, skipped, open, lastArea, shop: wallet, signOutTo, onPlayed, onSkipped, onFound, onShop, onGrade, onStart, onExit }: Progress & {
  world: World
  childId: string
  childName: string
  /** האזור שנמצאים בתוכו. בלעדיו: המפה */
  open?: Area
  /** האזור האחרון ששיחקו בו: המפה נפתחת עליו, והדמות עומדת לידו */
  lastArea?: string
  shop: ShopState
  /** מסך הכניסה שמגיעים אליו ביציאה */
  signOutTo?: string
  onPlayed: (stationId: string, level: Level, answers?: Answer[]) => Promise<number>
  /** קרב התחיל: מעכשיו המעבר פתוח, גם אם יוצאים באמצע */
  onSkipped: (stationId: string) => void
  onFound: OnFound
  onShop: (a: { action: string; box?: string; slot?: string; take?: boolean }) => Promise<ShopReply | null>
  onGrade: (grade: number) => void
  onStart: (areaId: string) => void
  onExit: () => void
}) {
  const { areas } = world, home = Math.max(0, areas.findIndex(a => a.id === lastArea))
  const [selected, setSelected] = useState(home)
  const [here, setHere] = useState<string>()
  const [busy, setBusy] = useState(false)
  const scene = useRef<AreaHandle>(null), spot = useRef<MapSpot | null>(null)
  if (open && areas[selected] !== open) setSelected(home)   // ״קדימה״ של הדפדפן נכנס לאזור שלא נבחר במפה
  const stations = useMemo(() => (open ? stationsOf(world, open) : []), [world, open])
  const [shopOpen, setShopOpen] = useState(false)
  const [grades, setGrades] = useState(false)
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

  const area = areas[selected]
  const hero = { shop, act: mood ?? idle, calm: shopOpen || busy, onShop: () => { scene.current?.leaveHouse(); setShopOpen(true) }, onHero: () => setHappy(n => n + 1) }
  const picker = <GradePicker grade={world.grade} onPick={g => { setGrades(false); if (g !== world.grade) onGrade(g) }} />

  return (
    <div className="ui-lp w-screen" data-area={open?.id}>
      <header className="c-header" data-strip>
        <HeroStrip {...hero} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo" src="/course/blocki-logo.svg" alt="blocki" />
        <button type="button" className="press c-light c-parentbtn w-gradebtn" aria-label={WORLD_UI.pickGrade} aria-expanded={grades} onClick={() => setGrades(o => !o)}>
          {fill(WORLD_UI.grade, { g: gradeLetter(world.grade) })}
        </button>
        <SignOutIconButton label={WORLD_UI.logout} size={44} to={signOutTo} />
      </header>
      {grades && !open && <div className="w-gradepanel">{picker}</div>}
      <div className="c-wrap m-wrap">
        <div className="c-side">
          <HeroCard {...hero}>
            <div className="w-kid">
              <p className="w-name">{childName}</p>
              {picker}
            </div>
          </HeroCard>
          <AreaCard key={open?.id} world={world} area={area} number={selected + 1} best={best} played={played} skipped={skipped} here={here}
            onStart={() => onStart(area.id)} onJump={open && (id => scene.current?.jump(id))} />
        </div>
        <main className="c-main">
          <section className="c-stage m-stage w-stage">
            {open
              ? <AreaScene key={open.id} ref={scene} area={open} stations={stations} turn={areas.indexOf(open)} place={placeOf(world.places, areas.indexOf(open))} childId={childId} shop={shop} best={best} played={played} skipped={skipped}
                  paused={shopOpen} onHere={setHere} onBusy={setBusy} onPlayed={onPlayed} onSkipped={onSkipped} onFound={find} onLanded={land} onShop={onShop} onExit={onExit} />
              : <GradeMap world={world} selected={selected} played={played} isNew={!played.length && !skipped.length} look={shop.look} home={home} calm={shopOpen} spot={spot} onSelect={setSelected} onEnter={i => onStart(areas[i].id)} />}
          </section>
        </main>
      </div>
      {shopOpen && <Shop shop={shop} onAction={onShop} onClose={closeShop} />}
    </div>
  )
}
