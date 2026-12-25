import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { CHILD_COOKIE, currentUser } from '@/lib/course/admin'
import { hasProductAccess } from '@/lib/product-access'
import { loginHref } from '@/lib/safe-next'
import { foundOn, learnedSpells, loadShop } from '@/lib/shop/wallet'
import { getWorld } from '@/lib/worlds/content'
import { learners, loadProgress } from '@/lib/worlds/server'
import { cleanLearned } from '@/lib/worlds/spells'
import { dayAt } from '@/lib/worlds/treasure'
import WorldClient from './WorldClient'

/** העולם של הכיתה לילד מחובר. עוד לא מקושר מאף עמוד (ע3 ב-docs/worlds/README.md). בלי כניסה: /worlds-test */
export default async function WorldPage({ params, searchParams }: {
  params: Promise<{ grade: string }>
  searchParams: Promise<{ child?: string | string[] }>
}) {
  const { grade } = await params, { child: asked } = await searchParams
  const world = /^[1-6]$/.test(grade) ? getWorld(Number(grade)) : null
  if (!world) notFound()

  const user = await currentUser()
  if (!user) redirect(loginHref(`/worlds/${grade}${typeof asked === 'string' ? `?${new URLSearchParams({ child: asked })}` : ''}`))
  if (!(await hasProductAccess(user.id, 'games'))) redirect('/access/games')

  const mine = await learners(user.id)
  if (mine.length === 0) redirect('/onboarding?next=games')
  const wanted = asked ?? (await cookies()).get(CHILD_COOKIE)?.value
  const child = mine.find(c => c.id === wanted) ?? (asked == null && mine.length === 1 ? mine[0] : null)
  if (!child) redirect('/select-child')

  const [progress, shop, found, learned] = await Promise.all([loadProgress(child.id), loadShop(child.id), foundOn(child.id, dayAt()), learnedSpells(child.id)])
  return (
    <WorldClient grade={world.grade} childId={child.id} childName={child.name} initial={progress} found={found} learned={cleanLearned(learned)}
      lastArea={world.areas.find(a => a.stations.includes(progress.last ?? ''))?.id}
      initialShop={shop ?? { coins: 0, look: {}, pending: null, gifts: 0, started: true }} />
  )
}
