import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { loginHref, savedLoginDestination, safeNext } from '@/lib/safe-next'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const jar = await cookies()
  const saved = jar.get('kidodo_next')?.value
  const next = safeNext(searchParams.get('next') ?? savedLoginDestination(saved))
  const code = searchParams.get('code')
  const supabase = await createClient()
  const { error } = code ? await supabase.auth.exchangeCodeForSession(code) : { error: true }
  const destination = error ? loginHref(next) + '&authError=1' : next
  const response = NextResponse.redirect(new URL(destination, origin))
  if (saved) response.cookies.set('kidodo_next', '', { path: '/', maxAge: 0 })
  return response
}
