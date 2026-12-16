import { redirect } from 'next/navigation'
import { loginHref, safeNext } from '@/lib/safe-next'

export default async function BagrutLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next, '/bagrut')
  redirect(loginHref(next === '/bagrut' || next.startsWith('/bagrut/') || next.startsWith('/bagrut?') ? next : '/bagrut'))
}
