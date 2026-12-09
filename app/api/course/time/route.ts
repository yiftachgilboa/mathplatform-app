import { NextResponse } from 'next/server'
import { adminClient, authorizeChild } from '@/lib/course/admin'

/** POST { childId, courseId, lessonId, stage, seconds } → זמן שהילד היה בתוך פעילות (לדוח ההורה). */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}))
  const auth = await authorizeChild(String(b.childId ?? ''), String(b.courseId ?? ''))
  if (!auth) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const stage = Number(b.stage), seconds = Math.min(3600, Math.round(Number(b.seconds)))
  const lessonId = String(b.lessonId ?? '')
  if (!lessonId || !(stage >= 1 && stage <= 5) || !(seconds >= 1)) return NextResponse.json({ error: 'bad input' }, { status: 400 })
  const { error } = await adminClient().from('course_time')
    .insert({ child_id: b.childId, course_id: b.courseId, lesson_id: lessonId, stage, seconds })
  // הטבלה עוד לא קיימת (מיגרציה 20261209 לא הורצה) — הזמן לא נשמר, בלי שגיאה לילד
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 200 })
  return NextResponse.json({ ok: true })
}
