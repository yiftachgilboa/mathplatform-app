import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import ParentDashboardClient from './ParentDashboardClient'

export default async function ParentDashboardPage({ searchParams }: { searchParams: Promise<{ childId?: string }> }) {
  const { childId } = await searchParams
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  let userId: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let db: any

  if (user) {
    userId = user.id
    db = supabase
  } else if (childId) {
    // ילד נכנס — שלוף parent_id שלו עם service role
    const s = createServiceClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    )
    const { data: child } = await s
      .from('children')
      .select('parent_id')
      .eq('id', childId)
      .single()
    if (!child) redirect('/login')
    userId = child.parent_id
    db = s
  } else {
    redirect('/login')
  }

  const { data: children } = await db
    .from('children')
    .select('id, name, grade, avatar, coins, theme')
    .eq('parent_id', userId)
    .order('created_at', { ascending: true })

  const childList = (children ?? []).map((c: any) => ({ ...c, grade: String(c.grade) }))

  const { data: gamesData } = await db
    .from('games')
    .select('id, title, grade, is_visible')
    .order('grade', { ascending: true })
    .order('id', { ascending: true })
  // Parents can assign work from any grade before a grade 5 dashboard has opened.
  const lighthouse = {
    id: 'math-decimals-quest-001', title: 'אי המגדלור — כפל מספר עשרוני בשלם',
    grade: 5, subject: 'math', topic: 'decimals', difficulty: 2, type: 'game',
    duration_minutes: 6, platforms: { mobile: true, tablet: true, desktop: true },
    orientation: 'both', language: 'he', tier: 'free', thumbnail: '⛵',
    sdk_version: '1.0', url: '/games/math-decimals-quest-001', is_visible: true,
  }
  const catalog = (gamesData ?? []).filter((g: { id: string }) => g.id !== 'math-fractions-quest-001')
  const index = catalog.findIndex((g: { id: string }) => g.id === lighthouse.id)
  if (index < 0 || catalog[index].title !== lighthouse.title || Number(catalog[index].grade) !== 5 || !catalog[index].is_visible) {
    const admin = createServiceClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    )
    const { error } = await admin.from('games').upsert(lighthouse, { onConflict: 'id' })
    if (error) {
      console.error('Could not register lighthouse for assignment', error.message)
    } else if (index < 0) {
      catalog.push(lighthouse)
    } else {
      catalog[index] = lighthouse
    }
  }
  const lessons = catalog.map((g: any) => ({ id: g.id, name: g.title, grade: String(g.grade) }))

  const childIds = childList.map((c: { id: string }) => c.id)

  const { data: childLessonsRows } = childIds.length > 0
    ? await db
        .from('child_lessons')
        .select('child_id, game_id, position')
        .in('child_id', childIds)
        .order('position', { ascending: true })
    : { data: [] }

  const childLessonsMap: Record<string, string[]> = {}
  for (const child of childList) {
    childLessonsMap[child.id] = []
  }
  for (const row of childLessonsRows ?? []) {
    if (childLessonsMap[row.child_id]) {
      childLessonsMap[row.child_id].push(row.game_id)
    }
  }

  return (
    <ParentDashboardClient
      children={childList}
      lessons={lessons ?? []}
      childLessonsMap={childLessonsMap}
      initialChildId={childId}
    />
  )
}
