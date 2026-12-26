'use client'
import { useCallback, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import type { ShopState } from '@/lib/shop/config'
import type { ShopReply } from '@/lib/shop/client'
import { type Answer, type Level, type Progress, type World } from '@/lib/worlds/content'
import type { OnFound } from './AreaScene'
import type { WorldLinks } from './WorldNav'
import WorldScreen from './WorldScreen'

/** העולם של כיתה: המסך, והאזור שנכנסו אליו. מי שמציג אותו (/worlds/<כיתה>, /worlds-test) מחליט איפה ההתקדמות נשמרת */
export default function WorldApp({ world, childId, childName, best, played, skipped, lastArea, shop, links, signOutTo, quietMap, onPlayed, onSkipped, onFound, onShop, onGrade }: Progress & {
  world: World
  childId: string
  childName: string
  lastArea?: string
  shop: ShopState
  links: WorldLinks
  signOutTo?: string
  quietMap?: boolean
  onPlayed: (stationId: string, level: Level, answers?: Answer[]) => Promise<number>
  /** קרב התחיל: מעכשיו המעבר פתוח, גם אם יוצאים באמצע */
  onSkipped: (stationId: string) => void
  /** נמצא מטמון (ה11). מרגע זה המטבעות שלו הם חלק מ-shop.coins */
  onFound: OnFound
  onShop: (a: { action: string; box?: string; slot?: string; take?: boolean }) => Promise<ShopReply | null>
  onGrade: (grade: number, replace: boolean) => void
}) {
  // האזור הפתוח הוא חלק מהכתובת, ולכן גם ״חזרה״ של הטלפון מחזירה למפה. pushState: בלי לחכות לשרת
  const open = useSearchParams().get('area'), area = world.areas.find(a => a.id === open)
  const [last, setLast] = useState(lastArea), pushed = useRef(false)
  if (area && area.id !== last) setLast(area.id)   // גם ב״קדימה״ של הדפדפן
  const enter = (id: string) => {
    const u = new URL(window.location.href)
    u.searchParams.set('area', id)
    pushed.current = true; window.history.pushState(null, '', u)
  }
  const exit = useCallback(() => {
    if (pushed.current) window.history.back()
    else { const u = new URL(window.location.href); u.searchParams.delete('area'); window.history.replaceState(null, '', u) }
    pushed.current = false
  }, [])

  return (
    <WorldScreen key={world.grade} world={world} childId={childId} childName={childName} best={best} played={played} skipped={skipped} open={area} lastArea={area?.id ?? last}
      shop={shop} links={links} signOutTo={signOutTo} quietMap={quietMap} onPlayed={onPlayed} onSkipped={onSkipped} onFound={onFound} onShop={onShop} onGrade={onGrade} onStart={enter} onExit={exit} />
  )
}
