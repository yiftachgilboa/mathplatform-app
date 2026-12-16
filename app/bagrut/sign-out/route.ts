import { NextResponse } from 'next/server'
import { CHILD_COOKIE } from '@/lib/course/admin'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const { origin } = new URL(request.url)
  if (request.headers.get('origin') !== origin) {
    return new Response(null, { status: 403 })
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  if (error) return new Response('ההתנתקות נכשלה. חזרו לעמוד הבגרויות ונסו שוב.', { status: 503 })

  const response = NextResponse.redirect(new URL('/bagrut/login', origin), 303)
  for (const name of [CHILD_COOKIE, 'kidodo_next']) {
    response.cookies.set(name, '', { path: '/', maxAge: 0 })
  }
  return response
}
