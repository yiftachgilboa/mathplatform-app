import { getCourse, allCourseIds } from '@/lib/course/content'
import { safeNext } from '@/lib/safe-next'
import LoginClient from './LoginClient'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; authError?: string }>
}) {
  const { next, authError } = await searchParams
  const course = getCourse(allCourseIds()[0])!
  return <LoginClient next={safeNext(next)} authError={authError === '1'} ui={course.ui.login} kid={course.avatars[0].img} />
}
