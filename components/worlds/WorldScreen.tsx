'use client'
import { useCallback, useLayoutEffect, useState } from 'react'
import { fill } from '@/lib/course/content'
import type { ShopState } from '@/lib/shop/config'
import { shareLook, type ShopReply } from '@/lib/shop/client'
import { WORLD_UI, gradeLetter, type World } from '@/lib/worlds/content'
import { useIdleAct } from '@/components/course/Hero'
import { HeroCard, HeroStrip, useHeroPose } from '@/components/course/HeroCard'
import Shop from '@/components/course/Shop'
import SignOutIconButton from '@/components/course/SignOutIconButton'
import GradeMap from './GradeMap'
import GradePicker from './GradePicker'
import StationCard from './StationCard'
import './worlds.css'

/**
 * מסך הכיתה: המפה משמאל, כרטיס הילד מימין ומתחתיו כרטיס המידע של התחנה שנבחרה.
 * טלפון: פס עליון (דמות, מטבעות, חנות, כיתה), המפה, וכרטיס המידע בתחתית.
 */
export default function WorldScreen({ world, childId, childName, stars, lastStation, shop, onShop, onGrade, onStart }: {
  world: World
  childId: string
  childName: string
  /** כוכבים לפי מזהה התחנה */
  stars: Record<string, number>
  /** התחנה האחרונה ששוחקה: המפה נפתחת עליה */
  lastStation?: string
  shop: ShopState
  onShop: (a: { action: string; box?: string; take?: boolean }) => Promise<ShopReply | null>
  onGrade: (grade: number) => void
  onStart: (stationId: string) => void
}) {
  const { stations } = world
  const [selected, setSelected] = useState(() => Math.max(0, stations.findIndex(s => s.id === lastStation)))
  const [shopOpen, setShopOpen] = useState(false)
  const [grades, setGrades] = useState(false)
  const [happy, setHappy] = useState(0)
  const mood = useHeroPose(happy), idle = useIdleAct(!mood && !shopOpen)

  useLayoutEffect(() => { shareLook(childId, shop.look) }, [childId, shop.look])
  const closeShop = useCallback(() => { setShopOpen(false); setHappy(n => n + 1) }, [])

  const station = stations[selected]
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
        <SignOutIconButton label={WORLD_UI.logout} size={44} />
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
          <StationCard station={station} number={selected + 1} stars={stars[station.id] ?? 0} onStart={() => onStart(station.id)} />
        </div>
        <main className="c-main">
          <section className="c-stage m-stage w-stage">
            <GradeMap world={world} selected={selected} stars={stars} onSelect={setSelected} />
          </section>
        </main>
      </div>
      {shopOpen && <Shop shop={shop} onAction={onShop} onClose={closeShop} />}
    </div>
  )
}
