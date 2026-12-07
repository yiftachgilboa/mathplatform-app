import { NextResponse } from 'next/server'
import { adminClient, authorizeChild, loadCourseState } from '@/lib/course/admin'
import { completeStage, validLesson } from '@/lib/course/record'
import { loadShop } from '@/lib/shop/wallet'

/** GET ?childId&courseId → מצב הילד בקורס + הארנק והדמות (רענון אחרי חזרה ממשחק) */
export async function GET(req: Request) {
  const u = new URL(req.url)
  const childId = u.searchParams.get('childId') ?? ''
  const courseId = u.searchParams.get('courseId') ?? ''
  const auth = await authorizeChild(childId, courseId)
  if (!auth) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const [state, shop] = await Promise.all([loadCourseState(childId, courseId, auth.course), loadShop(childId)])
  return NextResponse.json({ ...state, shop })
}

/** POST { childId, courseId, lessonId, stage, stars?, coins? } → סימון שלב כהושלם (סרטון / התנסות / משחק) + מטבעות. coins = כמה נוספו */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}))
  const auth = await authorizeChild(String(b.childId ?? ''), String(b.courseId ?? ''))
  const stage = Number(b.stage)
  if (!auth || !validLesson(auth.course, b.lessonId) || !(stage >= 1 && stage <= 4)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }
  const stars = Number(b.stars), collected = Number(b.coins)
  const extra: { stars?: number; coins?: number } = {}
  if (b.stars != null && Number.isFinite(stars)) extra.stars = stars
  if (b.coins != null && Number.isFinite(collected)) extra.coins = collected   // a game where coins are collected
  const coins = await completeStage({ childId: b.childId, course: auth.course, lessonId: b.lessonId }, stage, extra)
  return NextResponse.json({ ok: true, coins, shop: await loadShop(b.childId) })
}

/**
 * זמני, לבדיקות: DELETE { childId, courseId, lessonId } → מאפס את ההתקדמות של הילד בשיעור
 * (שלבים, ציון מבחן, תשובות, שליטה). מופעל בדאבל-קליק על שיעור בתפריט.
 */
export async function DELETE(req: Request) {
  const b = await req.json().catch(() => ({}))
  const auth = await authorizeChild(String(b.childId ?? ''), String(b.courseId ?? ''))
  if (!auth || !validLesson(auth.course, b.lessonId)) return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  const db = adminClient()
  const where = { child_id: b.childId, course_id: auth.course.courseId, lesson_id: b.lessonId }
  const results = await Promise.all(['course_progress', 'course_answers', 'course_mastery'].map(t => db.from(t).delete().match(where)))
  const err = results.find(r => r.error)?.error
  if (err) return NextResponse.json({ error: err.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}

/**
 * זמני, לבדיקות (דאבל־קליק על שלב במפה): PUT { childId, courseId, lessonId, stage, on }
 * on=true — השלב מסומן שנעשה; on=false — הסימון והתשובות של השלב נמחקים. stage=5 (מבחן) — השיעור הושג.
 * בלי מטבעות. להסיר לפני השקה, יחד עם הדאבל־קליק.
 */
export async function PUT(req: Request) {
  const b = await req.json().catch(() => ({}))
  const auth = await authorizeChild(String(b.childId ?? ''), String(b.courseId ?? ''))
  const stage = Number(b.stage)
  if (!auth || !validLesson(auth.course, b.lessonId) || !(stage >= 1 && stage <= 5)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }
  const db = adminClient()
  const where = { child_id: b.childId, course_id: auth.course.courseId, lesson_id: b.lessonId }
  let error
  if (stage === 5) {
    ({ error } = await db.from('course_mastery').upsert({ ...where, via: 'test' }, { onConflict: 'child_id,course_id,lesson_id', ignoreDuplicates: true }))
  } else if (b.on) {
    const now = new Date().toISOString();
    ({ error } = await db.from('course_progress').upsert({ ...where, stage, completed_at: now, updated_at: now }, { onConflict: 'child_id,course_id,lesson_id,stage' }))
  } else {
    const res = await Promise.all(['course_progress', 'course_answers'].map(t => db.from(t).delete().match({ ...where, stage })))
    error = res.find(r => r.error)?.error
  }
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
