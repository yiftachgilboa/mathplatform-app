import { redirect } from 'next/navigation'
import { loginHref } from '@/lib/safe-next'
import { cookies } from 'next/headers'
import { getCourse, avatarImg } from '@/lib/course/content'
import { currentUser, purchasedCourses, enrollments, ensureEnrollment, CHILD_COOKIE } from '@/lib/course/admin'
import MyCoursesClient, { type CourseCard } from './MyCoursesClient'

/** כתובת השיעור הנוכחי של ילד בקורס */
// המסך המרכזי של הקורס הוא המפה (עמוד השיעור הישן נשאר בכתובת שלו)
async function lessonHref(courseId: string, childId: string) {
  return `/course/${courseId}/map?child=${childId}`
}

export default async function CoursePage({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  const { child } = await searchParams
  const user = await currentUser()
  if (!user) redirect(loginHref(child ? `/course?${new URLSearchParams({ child })}` : '/course'))

  const [purchased, enrolled] = await Promise.all([purchasedCourses(user.id), enrollments(user.id)])
  if (purchased.length === 0) redirect('/course/no-access')

  // ילד מסוים (מלוח הילד ?child=, או מכניסת ילד) → הקורס שלו, ונרשם אם עוד לא
  const wanted = child ?? (await cookies()).get(CHILD_COOKIE)?.value
  if (wanted) {
    const courseId = enrolled.find(e => e.child_id === wanted && purchased.includes(e.course_id))?.course_id
      ?? purchased.find(id => getCourse(id))
    const enr = courseId ? await ensureEnrollment(user.id, wanted, courseId) : null
    if (enr) redirect(await lessonHref(enr.course_id, enr.child_id))
  }

  // קורס שנקנה ועוד לא שויך לילד (רכישה = ילד אחד) → כניסה ראשונה
  const pending = purchased.find(id =>
    purchased.filter(p => p === id).length > enrolled.filter(e => e.course_id === id).length
  )
  if (pending) redirect(`/course/${pending}/welcome`)

  const active = enrolled.filter(e => getCourse(e.course_id) && purchased.includes(e.course_id))
  if (active.length === 0) redirect('/course/no-access')
  if (active.length === 1) redirect(await lessonHref(active[0].course_id, active[0].child_id))

  const cards: CourseCard[] = await Promise.all(active.map(async e => {
    const course = getCourse(e.course_id)!
    return {
      href: await lessonHref(e.course_id, e.child_id),
      childName: e.children?.name ?? '',
      courseTitle: course.courseTitle,
      avatar: avatarImg(course, e.avatar),
    }
  }))
  const ui = getCourse(active[0].course_id)!.ui
  return <MyCoursesClient title={ui.myCourses} cards={cards} />
}
