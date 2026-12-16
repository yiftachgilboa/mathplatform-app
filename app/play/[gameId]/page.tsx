import { hasProductAccess } from '@/lib/product-access'
import { loginHref } from '@/lib/safe-next'
import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import GameFrame from './GameFrame'

export default async function PlayPage({
  params,
  searchParams,
}: {
  params: Promise<{ gameId: string }>
  searchParams: Promise<{ childId?: string }>
}) {
  const { gameId } = await params
  const { childId } = await searchParams

  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  const destination = `/play/${encodeURIComponent(gameId)}` + (childId ? `?${new URLSearchParams({ childId })}` : '')
  if (!user) redirect(loginHref(destination))
  if (!(await hasProductAccess(user.id, 'games'))) redirect('/access/games')
  if (!childId) redirect('/games')

  const [{ data: game }, { data: child }] = await Promise.all([
    supabase.from('games').select('id, title, url').eq('id', gameId).single(),
    supabase.from('children').select('id, name, parent_id').eq('id', childId).single(),
  ])

  if (!game || !child || child.parent_id !== user.id) notFound()

  const gameUrl = `${game.url}?childId=${childId}`

  return (
    <div className="h-screen flex flex-col bg-black">
      <div className="flex items-center gap-3 px-4 py-2 bg-gray-900">
        <a
          href={`/child/${childId}`}
          className="text-sm text-gray-400 hover:text-white transition"
        >
          → חזרה
        </a>
        <span className="text-white font-medium text-sm">{game.title}</span>
      </div>
      <GameFrame url={gameUrl} title={game.title} />
    </div>
  )
}
