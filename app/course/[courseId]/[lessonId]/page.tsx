import { loginHref } from '@/lib/safe-next'
import { redirect, notFound } from 'next/navigation'
import { getCourse, avatarImg } from '@/lib/course/content'
import { currentUser, enrollments, purchasedCourses, loadCourseState, ensureEnrollment } from '@/lib/course/admin'
import { loadShop } from '@/lib/shop/wallet'
import CourseClient from './CourseClient'

/** עמוד השיעור — Server: הרשאה + התקדמות. ה-UI ב-CourseClient. */
export default async function LessonPage({ params, searchParams }: {
  params: Promise<{ courseId: string; lessonId: string }>
  searchParams: Promise<{ child?: string; stage?: string }>
}) {
  const { courseId, lessonId } = await params
  const { child, stage } = await searchParams
  const course = getCourse(courseId)
  if (!course) notFound()
  const lessonIdx = course.lessons.findIndex(l => l.id === lessonId)
  if (lessonIdx === -1) notFound()

  const user = await currentUser()
  if (!user) {
    const query = new URLSearchParams()
    if (child) query.set('child', child)
    if (stage) query.set('stage', stage)
    redirect(loginHref(`/course/${courseId}/${lessonId}` + (query.size ? `?${query}` : '')))
  }

  const [purchased, enrolled] = await Promise.all([purchasedCourses(user.id), enrollments(user.id)])
  if (!purchased.includes(courseId)) redirect('/course/no-access')
  const mine = enrolled.filter(e => e.course_id === courseId)
  // הילד שביקשו (רושמים אותו אם צריך) — לא עוברים בשקט לילד אחר
  const enr = child
    ? mine.find(e => e.child_id === child) ?? await ensureEnrollment(user.id, child, courseId)
    : mine[0]
  if (!enr) redirect('/course')

  const [state, shop] = await Promise.all([loadCourseState(enr.child_id, courseId, course), loadShop(enr.child_id)])
  const stageNum = Number(stage)

  return (
    <CourseClient
      course={course}
      childId={enr.child_id}
      childName={enr.children?.name ?? ''}
      avatar={avatarImg(course, enr.avatar)}
      initialLesson={lessonIdx}
      initialStage={stageNum >= 1 && stageNum <= 5 ? stageNum : null}
      initialState={state}
      initialShop={shop}
    />
  )
}
