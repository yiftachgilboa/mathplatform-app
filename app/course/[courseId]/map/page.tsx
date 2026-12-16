import { loginHref } from '@/lib/safe-next'
import { redirect, notFound } from 'next/navigation'
import { cookies } from 'next/headers'
import { getCourse, avatarImg } from '@/lib/course/content'
import { currentUser, enrollments, purchasedCourses, loadCourseState, ensureEnrollment, loadMapSave, CHILD_COOKIE } from '@/lib/course/admin'
import { loadShop } from '@/lib/shop/wallet'
import MapCourse from '@/components/course/MapCourse'
import { cleanMap } from '@/lib/course/mapSave'

/** עמוד הילד (המפה) — המסך המרכזי של הקורס (כניסה, /course ולוח הילד במתיקה מגיעים לכאן); עמוד השיעור הישן נשאר בכתובת שלו. Server: הרשאה + התקדמות; ה-UI ב-MapCourse. */
export default async function MapPage({ params, searchParams }: {
  params: Promise<{ courseId: string }>
  searchParams: Promise<{ child?: string }>
}) {
  const { courseId } = await params
  const course = getCourse(courseId)
  if (!course) notFound()

  const user = await currentUser()
  const { child: requestedChild } = await searchParams
  if (!user) {
    const query = requestedChild ? `?${new URLSearchParams({ child: requestedChild })}` : ''
    redirect(loginHref(`/course/${courseId}/map${query}`))
  }

  const [purchased, enrolled] = await Promise.all([purchasedCourses(user.id), enrollments(user.id)])
  if (!purchased.includes(courseId)) redirect('/course/no-access')
  const mine = enrolled.filter(e => e.course_id === courseId)
  const child = requestedChild ?? (await cookies()).get(CHILD_COOKIE)?.value
  const enr = child ? mine.find(e => e.child_id === child) ?? await ensureEnrollment(user.id, child, courseId) : mine[0]
  if (!enr) redirect('/course')

  const [state, shop, map] = await Promise.all([loadCourseState(enr.child_id, courseId, course), loadShop(enr.child_id), loadMapSave(enr.child_id, courseId)])
  return (
    <MapCourse course={course} childId={enr.child_id} childName={enr.children?.name ?? ''} avatar={avatarImg(course, enr.avatar)}
      initialState={state} initialShop={shop} initialMap={cleanMap(map)} />
  )
}
