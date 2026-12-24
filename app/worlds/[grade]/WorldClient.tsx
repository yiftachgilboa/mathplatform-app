'use client'
import { useRouter } from 'next/navigation'
import WorldApp from '@/components/worlds/WorldApp'
import { loginHref } from '@/lib/safe-next'
import type { ShopState } from '@/lib/shop/config'
import { getWorld, type Progress } from '@/lib/worlds/content'
import { useSavedProgress } from '@/lib/worlds/savedProgress'

export default function WorldClient({ grade, childId, childName, initial, lastArea, initialShop }: {
  grade: number
  childId: string
  childName: string
  initial: Progress
  lastArea?: string
  initialShop: ShopState
}) {
  const router = useRouter()
  const saved = useSavedProgress(childId, initial, initialShop)
  return (
    <WorldApp world={getWorld(grade)!} childId={childId} childName={childName} lastArea={lastArea} signOutTo={loginHref(`/worlds/${grade}`)}
      {...saved} onGrade={g => router.push(`/worlds/${g}?child=${childId}`)} />
  )
}
