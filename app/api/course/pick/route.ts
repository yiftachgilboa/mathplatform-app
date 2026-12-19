import { NextResponse } from 'next/server'
import { adminClient, authorizeChild, loadMapSave } from '@/lib/course/admin'
import { cleanMap } from '@/lib/course/mapSave'
import { getCourse } from '@/lib/course/content'

/** POST { childId, courseId, pick: [{id, stage}] } → סימון ההורה בדוח (עד 2) נשמר במפה של הילד, בלי לגעת בשאר. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}))
  const courseId = String(b.courseId ?? '')
  const childId = String(b.childId ?? '')
  const auth = await authorizeChild(childId, courseId)
  const course = getCourse(courseId)
  if (!auth || !course) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const list = Array.isArray(b.pick) ? b.pick : []
  const pick = list
    .filter((p: { id?: unknown; stage?: unknown }) => typeof p?.id === 'string' && course.lessons.some(l => l.id === p.id) && Number.isInteger(p.stage))
    .map((p: { id: string; stage: number }) => ({ id: p.id, stage: p.stage })).slice(-2)
  const cur = cleanMap(await loadMapSave(childId, courseId)) ?? { steps: 0, worlds: [course.lessons[0].id], last: null }
  const { pick: _old, ...rest } = cur
  void _old
  const map = { ...rest, ...(pick.length ? { pick } : {}) }
  const { error } = await adminClient().from('course_enrollments').update({ map }).eq('child_id', childId).eq('course_id', courseId)
  if (error) return NextResponse.json({ ok: false, error: error.message })
  return NextResponse.json({ ok: true })
}
