'use client'
import { useRouter } from 'next/navigation'
import WorldApp from '@/components/worlds/WorldApp'
import { loginHref } from '@/lib/safe-next'
import type { ShopState } from '@/lib/shop/config'
import { getWorld, type Progress } from '@/lib/worlds/content'
import { useSavedProgress } from '@/lib/worlds/savedProgress'
import { useSpellSync } from '@/lib/worlds/mySpells'

export default function WorldClient({ grade, childId, childName, initial, lastArea, initialShop, found, learned }: {
  grade: number
  childId: string
  childName: string
  initial: Progress
  lastArea?: string
  initialShop: ShopState
  /** המטמונים שכבר נמצאו היום */
  found: string[]
  /** הקסמים שנלמדו, גם במכשיר אחר */
  learned: string[]
}) {
  const router = useRouter()
  const saved = useSavedProgress(childId, initial, initialShop, found)
  useSpellSync(childId, learned)
  return (
    <WorldApp world={getWorld(grade)!} childId={childId} childName={childName} lastArea={lastArea} signOutTo={loginHref(`/worlds/${grade}`)}
      links={{ course: `/course?child=${childId}`, parent: '/parent/dashboard' }}
      {...saved} onGrade={(g, replace) => router[replace ? 'replace' : 'push'](`/worlds/${g}?child=${childId}`)} />
  )
}
