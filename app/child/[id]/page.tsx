export const dynamic = 'force-dynamic';

import { hasProductAccess } from '@/lib/product-access'
import { loginHref } from '@/lib/safe-next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import ChildDashboardClient from './ChildDashboardClient'
import { getCourse } from '@/lib/course/content'
import { coursePlatformGames } from '@/lib/course/platformGames'

export default async function ChildDashboardPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  // Session check
  const { data: { user } } = await supabase.auth.getUser()

  // רק הורה מחובר רואה את הלוח (גם כניסת ילד יוצרת session של ההורה) — בלי כניסה ← לכניסה
  if (!user) redirect(loginHref(`/child/${encodeURIComponent(id)}`))
  if (!(await hasProductAccess(user.id, 'games'))) redirect('/access/games')
  const { data: child } = await supabase
    .from('children')
    .select('id, name, grade, coins, theme')
    .eq('id', id)
    .eq('parent_id', user.id)
    .single()
  if (!child) redirect('/select-child')

  const serviceClient = createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!
  )
  // Register the grade 5 adventure once, preserving visibility and existing assignments.
  if (Number(child.grade) === 5) {
    const { data: existing, error } = await serviceClient.from('games')
      .select('id').eq('id', 'math-decimals-quest-001').maybeSingle()
    if (!error && !existing) {
      const { error: registrationError } = await serviceClient.from('games').upsert({
        id: 'math-decimals-quest-001', title: 'אי המגדלור', subject: 'math',
        topic: 'decimals', grade: 5, difficulty: 2, type: 'game', duration_minutes: 6,
        platforms: { mobile: true, tablet: true, desktop: true }, orientation: 'both',
        language: 'he', tier: 'free', thumbnail: '⛵', sdk_version: '1.0',
        url: '/games/math-decimals-quest-001', is_visible: true,
      }, { onConflict: 'id', ignoreDuplicates: true })
      if (registrationError) console.error('Lighthouse registration failed', registrationError.message)
    }
  }

  // Register the grade 5 adventure once, preserving visibility and existing assignments.
  if (Number(child.grade) === 5) {
    const { data: existing, error } = await serviceClient.from('games')
      .select('id').eq('id', 'math-fractions-quest-001').maybeSingle()
    if (!error && !existing) {
      const { error: registrationError } = await serviceClient.from('games').upsert({
        id: 'math-fractions-quest-001', title: 'אי המגדלור — כפל שבר בשלם', subject: 'math',
        topic: 'fractions', grade: 5, difficulty: 2, type: 'game', duration_minutes: 6,
        platforms: { mobile: true, tablet: true, desktop: true }, orientation: 'both',
        language: 'he', tier: 'free', thumbnail: '⛵', sdk_version: '1.0',
        url: '/games/math-fractions-quest-001', is_visible: true,
      }, { onConflict: 'id', ignoreDuplicates: true })
      if (registrationError) console.error('Fraction lighthouse registration failed', registrationError.message)
    }
  }

  // Fetch parent-assigned track for this child
  const { data: childLessons } = await supabase
    .from('child_lessons')
    .select('game_id, position')
    .eq('child_id', id)
    .order('position', { ascending: true })

  let games
  if (childLessons && childLessons.length > 0) {
    // Load games in the order the parent defined
    const gameIds = childLessons.map(l => l.game_id)
    const { data: fetchedGames } = await supabase
      .from('games')
      .select('id, title, topic, thumbnail, bg_image')
      .in('id', gameIds)
      .eq('is_visible', true)
    // Re-order to match the parent's track order
    const byId = Object.fromEntries((fetchedGames ?? []).map(g => [g.id, g]))
    games = gameIds.map(gid => byId[gid]).filter(Boolean)
  } else {
    // Fallback: all games for this grade, ordered by difficulty
    const { data: gradeGames } = await supabase
      .from('games')
      .select('id, title, topic, thumbnail, bg_image')
      .eq('grade', child.grade)
      .eq('is_visible', true)
      .order('difficulty', { ascending: true })
    // משחקי הקורס של הכיתה — תמיד, בסדר השיעורים, גם לפני שנוספה להם שורה ב-games
    const fromCourse = coursePlatformGames()
      .filter(g => g.grade === child.grade)
      .map(g => ({ id: g.id, title: g.title, topic: g.topic, thumbnail: g.thumbnail, bg_image: null }))
    const ids = new Set(fromCourse.map(g => g.id))
    games = [...(gradeGames ?? []).filter(g => !ids.has(g.id)), ...fromCourse]
  }

  // Fetch progress using service role (works for both parent and child sessions)

  const { data: progressData } = await serviceClient
    .from('progress')
    .select('game_id, stars')
    .eq('child_id', id)

  // הילד רשום לקורס? → כפתור חזרה לשיעור הנוכחי שלו בקורס
  let courseHref: string | null = null
  const { data: enrollment } = await serviceClient
    .from('course_enrollments')
    .select('course_id')
    .eq('child_id', id)
    .order('created_at')
    .limit(1)
    .maybeSingle()
  const course = enrollment ? getCourse(enrollment.course_id) : undefined
  if (course) {
    courseHref = `/course/${course.courseId}/map?child=${id}`
  }
  // תמיד יש מעבר לקורס — גם לילד שעוד לא רשום (שם הוא מגיע לכניסה / ״אין גישה״)
  const enrolled = !!courseHref
  courseHref ??= `/course?child=${id}`

  return <ChildDashboardClient child={child} games={games} progress={progressData ?? []} courseHref={courseHref} enrolled={enrolled} />
}
