import { NextResponse } from 'next/server'
import { adminClient, authorizeChild } from '@/lib/course/admin'
import { cleanMap } from '@/lib/course/mapSave'

/** POST { childId, courseId, map } → שומר את המפה של הילד (map: null = איפוס). */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}))
  const auth = await authorizeChild(String(b.childId ?? ''), String(b.courseId ?? ''))
  if (!auth) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const map = b.map === null ? null : cleanMap(b.map)
  if (b.map !== null && !map) return NextResponse.json({ error: 'bad map' }, { status: 400 })
  const { error } = await adminClient()
    .from('course_enrollments')
    .update({ map })
    .eq('child_id', b.childId)
    .eq('course_id', b.courseId)
  // עמודה שעוד לא נוספה (המיגרציה לא הורצה) — המפה נשמרת בינתיים רק במכשיר
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 200 })
  return NextResponse.json({ ok: true })
}
