import { safeNext } from '@/lib/safe-next'
import LoginClient from './LoginClient'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; authError?: string }>
}) {
  const { next, authError } = await searchParams
  return <LoginClient next={safeNext(next)} authError={authError === '1'} />
}
