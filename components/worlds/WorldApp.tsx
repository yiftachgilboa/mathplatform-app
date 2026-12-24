'use client'
import { useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import type { ShopState } from '@/lib/shop/config'
import type { ShopReply } from '@/lib/shop/client'
import { stationsOf, type Answer, type Level, type Progress, type World } from '@/lib/worlds/content'
import AreaScene from './AreaScene'
import WorldScreen from './WorldScreen'

/** העולם של כיתה: המפה, והאזור שנכנסו אליו. מי שמציג אותו (/worlds/<כיתה>, /worlds-test) מחליט איפה ההתקדמות נשמרת */
export default function WorldApp({ world, childId, childName, best, played, lastArea, shop, signOutTo, onPlayed, onShop, onGrade }: Progress & {
  world: World
  childId: string
  childName: string
  lastArea?: string
  shop: ShopState
  signOutTo?: string
  onPlayed: (stationId: string, level: Level, answers?: Answer[]) => Promise<number>
  onShop: (a: { action: string; box?: string; take?: boolean }) => Promise<ShopReply | null>
  onGrade: (grade: number) => void
}) {
  // האזור הפתוח הוא חלק מהכתובת, ולכן גם ״חזרה״ של הטלפון מחזירה למפה. pushState: בלי לחכות לשרת
  const open = useSearchParams().get('area'), turn = world.areas.findIndex(a => a.id === open), area = world.areas[turn]
  const [last, setLast] = useState(area?.id ?? lastArea), pushed = useRef(false)
  const url = (id?: string) => {
    const u = new URL(window.location.href)
    if (id) u.searchParams.set('area', id); else u.searchParams.delete('area')
    return u
  }
  const enter = (id: string) => { setLast(id); pushed.current = true; window.history.pushState(null, '', url(id)) }
  const exit = () => { if (pushed.current) window.history.back(); else window.history.replaceState(null, '', url()); pushed.current = false }

  if (area) return (
    <AreaScene key={area.id} area={area} stations={stationsOf(world, area)} turn={turn} biome={world.biome} childId={childId} look={shop.look} coins={shop.coins} best={best} played={played}
      onPlayed={onPlayed} onExit={exit} />
  )
  return (
    <WorldScreen key={world.grade} world={world} childId={childId} childName={childName} best={best} played={played} lastArea={last}
      shop={shop} signOutTo={signOutTo} onShop={onShop} onGrade={onGrade} onStart={enter} />
  )
}
