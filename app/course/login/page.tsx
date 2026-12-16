import { redirect } from 'next/navigation'
import { loginHref, safeNext } from '@/lib/safe-next'

export default async function CourseLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  redirect(loginHref(safeNext((await searchParams).next, '/course')))
}
