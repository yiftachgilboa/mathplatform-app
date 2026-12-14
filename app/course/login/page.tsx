import { redirect } from 'next/navigation'
import { getCourse, allCourseIds } from '@/lib/course/content'
import { currentUser } from '@/lib/course/admin'
import { safeNext } from '@/lib/safe-next'
import CourseLoginClient from './CourseLoginClient'

/** כניסה לקורס בשפה של blocki (במקום /login של מתיקה) */
export default async function CourseLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next, '/course')
  if (await currentUser()) redirect(next)
  const course = getCourse(allCourseIds()[0])!
  return <CourseLoginClient next={next} ui={course.ui.login} kid={course.avatars[0].img} />
}
