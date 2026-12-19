import { loginHref } from '@/lib/safe-next'
import { redirect, notFound } from 'next/navigation'
import { cookies } from 'next/headers'
import { getCourse } from '@/lib/course/content'
import { currentUser, enrollments, purchasedCourses, loadParentReport, loadMapSave, CHILD_COOKIE } from '@/lib/course/admin'
import { cleanMap } from '@/lib/course/mapSave'
import ParentReport from '@/components/course/ParentReport'

/** דוח הורה לקורס. Server: הרשאה + נתונים; ה-UI ב-ParentReport. */
export default async function ParentReportPage({ params, searchParams }: {
  params: Promise<{ courseId: string }>
  searchParams: Promise<{ child?: string }>
}) {
  const { courseId } = await params
  const course = getCourse(courseId)
  if (!course) notFound()

  const base = `/course/${courseId}/parent`
  const user = await currentUser()
  const { child: requestedChild } = await searchParams
  if (!user) redirect(loginHref(base + (requestedChild ? `?${new URLSearchParams({ child: requestedChild })}` : '')))

  const [purchased, enrolled] = await Promise.all([purchasedCourses(user.id), enrollments(user.id)])
  if (!purchased.includes(courseId)) redirect('/course/no-access')
  const mine = enrolled.filter(e => e.course_id === courseId)
  if (!mine.length) redirect('/course')
  const want = requestedChild ?? (await cookies()).get(CHILD_COOKIE)?.value
  const enr = mine.find(e => e.child_id === want) ?? mine[0]

  const [report, saved] = await Promise.all([loadParentReport(enr.child_id, courseId, course), loadMapSave(enr.child_id, courseId)])
  const pick = cleanMap(saved)?.pick ?? []
  return (
    <ParentReport courseId={courseId} course={course} initialPick={pick} report={report} childId={enr.child_id} childName={enr.children?.name ?? ''}
      kids={mine.map(e => ({ id: e.child_id, name: e.children?.name ?? '' }))}
      childHref={`/course/${courseId}/map?child=${enr.child_id}`} basePath={base} />
  )
}
