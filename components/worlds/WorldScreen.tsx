'use client'
import { useCallback, useLayoutEffect, useState } from 'react'
import { fill } from '@/lib/course/content'
import type { ShopState } from '@/lib/shop/config'
import { shareLook, type ShopReply } from '@/lib/shop/client'
import { WORLD_UI, gradeLetter, type Progress, type World } from '@/lib/worlds/content'
import { useIdleAct } from '@/components/course/Hero'
import { HeroCard, HeroStrip, useHeroPose } from '@/components/course/HeroCard'
import Shop from '@/components/course/Shop'
import SignOutIconButton from '@/components/course/SignOutIconButton'
import AreaCard from './AreaCard'
import GradeMap from './GradeMap'
import GradePicker from './GradePicker'
import './worlds.css'

/**
 * מסך הכיתה: המפה משמאל, כרטיס הילד מימין ומתחתיו כרטיס המידע של האזור שנבחר.
 * טלפון: פס עליון (דמות, מטבעות, חנות, כיתה), המפה, וכרטיס המידע בתחתית.
 */
export default function WorldScreen({ world, childId, childName, best, played, lastArea, shop, signOutTo, onShop, onGrade, onStart }: Progress & {
  world: World
  childId: string
  childName: string
  /** האזור האחרון ששיחקו בו: המפה נפתחת עליו, והדמות עומדת לידו */
  lastArea?: string
  shop: ShopState
  /** מסך הכניסה שמגיעים אליו ביציאה */
  signOutTo?: string
  onShop: (a: { action: string; box?: string; take?: boolean }) => Promise<ShopReply | null>
  onGrade: (grade: number) => void
  onStart: (areaId: string) => void
}) {
  const { areas } = world, home = Math.max(0, areas.findIndex(a => a.id === lastArea))
  const [selected, setSelected] = useState(home)
  const [shopOpen, setShopOpen] = useState(false)
  const [grades, setGrades] = useState(false)
  const [happy, setHappy] = useState(0)
  const mood = useHeroPose(happy), idle = useIdleAct(!mood && !shopOpen)

  useLayoutEffect(() => { shareLook(childId, shop.look) }, [childId, shop.look])
  const closeShop = useCallback(() => { setShopOpen(false); setHappy(n => n + 1) }, [])

  const area = areas[selected]
  const hero = { shop, act: mood ?? idle, calm: shopOpen, onShop: () => setShopOpen(true), onHero: () => setHappy(n => n + 1) }
  const picker = <GradePicker grade={world.grade} onPick={g => { setGrades(false); onGrade(g) }} />

  return (
    <div className="ui-lp w-screen">
      <header className="c-header" data-strip>
        <HeroStrip {...hero} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo" src="/course/blocki-logo.svg" alt="blocki" />
        <button type="button" className="press c-light c-parentbtn w-gradebtn" aria-label={WORLD_UI.pickGrade} aria-expanded={grades} onClick={() => setGrades(o => !o)}>
          {fill(WORLD_UI.grade, { g: gradeLetter(world.grade) })}
        </button>
        <SignOutIconButton label={WORLD_UI.logout} size={44} to={signOutTo} />
      </header>
      {grades && <div className="w-gradepanel">{picker}</div>}
      <div className="c-wrap m-wrap">
        <div className="c-side">
          <HeroCard {...hero}>
            <div className="w-kid">
              <p className="w-name">{childName}</p>
              {picker}
            </div>
          </HeroCard>
          <AreaCard world={world} area={area} number={selected + 1} best={best} played={played} onStart={() => onStart(area.id)} />
        </div>
        <main className="c-main">
          <section className="c-stage m-stage w-stage">
            <GradeMap world={world} selected={selected} played={played} look={shop.look} home={home} calm={shopOpen} onSelect={setSelected} onEnter={i => onStart(areas[i].id)} />
          </section>
        </main>
      </div>
      {shopOpen && <Shop shop={shop} onAction={onShop} onClose={closeShop} />}
    </div>
  )
}
