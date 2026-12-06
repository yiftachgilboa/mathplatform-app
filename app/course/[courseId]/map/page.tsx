import { redirect, notFound } from 'next/navigation'
import { cookies } from 'next/headers'
import { getCourse, avatarImg } from '@/lib/course/content'
import { currentUser, enrollments, purchasedCourses, loadCourseState, ensureEnrollment, CHILD_COOKIE } from '@/lib/course/admin'
import { loadShop } from '@/lib/shop/wallet'
import MapCourse from '@/components/course/MapCourse'

/** עמוד הילד (המפה) — לצד עמוד הקורס הקיים, לא במקומו. Server: הרשאה + התקדמות; ה-UI ב-MapCourse. */
export default async function MapPage({ params, searchParams }: {
  params: Promise<{ courseId: string }>
  searchParams: Promise<{ child?: string }>
}) {
  const { courseId } = await params
  const course = getCourse(courseId)
  if (!course) notFound()

  const user = await currentUser()
  if (!user) redirect(`/login?next=/course/${courseId}/map`)

  const [purchased, enrolled] = await Promise.all([purchasedCourses(user.id), enrollments(user.id)])
  if (!purchased.includes(courseId)) redirect('/course/no-access')
  const mine = enrolled.filter(e => e.course_id === courseId)
  const child = (await searchParams).child ?? (await cookies()).get(CHILD_COOKIE)?.value
  const enr = child ? mine.find(e => e.child_id === child) ?? await ensureEnrollment(user.id, child, courseId) : mine[0]
  if (!enr) redirect('/course')

  const [state, shop] = await Promise.all([loadCourseState(enr.child_id, courseId, course), loadShop(enr.child_id)])
  return (
    <MapCourse course={course} childId={enr.child_id} childName={enr.children?.name ?? ''} avatar={avatarImg(course, enr.avatar)}
      initialState={state} initialShop={shop} />
  )
}
