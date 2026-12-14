import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { safeNext } from '@/lib/safe-next'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  if (code) {
    const supabase = await createClient()
    await supabase.auth.exchangeCodeForSession(code)
  }
  // ?next, ואם Supabase השמיט אותו — העוגייה שעמוד הכניסה של הקורס שם לפני Google
  const jar = await cookies()
  const saved = jar.get('kidodo_next')?.value
  const next = searchParams.get('next') ?? (saved ? decodeURIComponent(saved) : null)
  const res = NextResponse.redirect(`${origin}${safeNext(next)}`)
  if (saved) res.cookies.set('kidodo_next', '', { path: '/', maxAge: 0 })
  return res
}
