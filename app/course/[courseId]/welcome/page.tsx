import { loginHref } from '@/lib/safe-next'
import { redirect, notFound } from 'next/navigation'
import { getCourse } from '@/lib/course/content'
import { adminClient, currentUser, purchasedCourses, enrollments } from '@/lib/course/admin'
import WelcomeClient from './WelcomeClient'

/** כניסה ראשונה לקורס: בחירת ילד / שם → דמות → יוצאים לדרך. ?new=1 = הוספת ילד ממסך ההורה */
export default async function WelcomePage({ params, searchParams }: {
  params: Promise<{ courseId: string }>
  searchParams: Promise<{ new?: string }>
}) {
  const { courseId } = await params
  const adding = (await searchParams).new === '1'
  const course = getCourse(courseId)
  if (!course) notFound()

  const user = await currentUser()
  if (!user) redirect(loginHref(`/course/${courseId}/welcome${adding ? '?new=1' : ''}`))

  const [purchased, enrolled] = await Promise.all([purchasedCourses(user.id), enrollments(user.id)])
  const seats = purchased.filter(id => id === courseId).length
  const inCourse = enrolled.filter(e => e.course_id === courseId)
  if (seats === 0) redirect('/course/no-access')
  if (!adding && inCourse.length >= seats) redirect('/course')

  // ילדים קיימים שעוד לא רשומים לקורס הזה
  const { data: kids } = await adminClient().from('children').select('id, name').eq('parent_id', user.id).order('created_at')
  const taken = new Set(inCourse.map(e => e.child_id))
  const children = (kids ?? []).filter(k => !taken.has(k.id))

  return <WelcomeClient courseId={courseId} ui={course.ui} avatars={course.avatars} existing={children}
    backHref={adding && inCourse.length ? `/course/${courseId}/parent` : undefined} />
}
