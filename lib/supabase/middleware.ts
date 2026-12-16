import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { LAST_PRODUCT_COOKIE, productForDestination } from '@/lib/product-navigation'
import { safeNext } from '@/lib/safe-next'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  if (user && pathname === '/login') {
    const response = NextResponse.redirect(new URL(safeNext(request.nextUrl.searchParams.get('next')), request.url))
    for (const cookie of supabaseResponse.cookies.getAll()) response.cookies.set(cookie)
    return response
  }

  const remember = pathname === '/course' || pathname === '/games' ||
    pathname === '/bagrut/index.html' || /^\/child\/[^/]+$/.test(pathname) ||
    /^\/course\/[^/]+\/map$/.test(pathname)
  const product = remember ? productForDestination(pathname) : undefined
  if (user && product && !request.headers.has('next-router-prefetch') &&
      request.cookies.get(LAST_PRODUCT_COOKIE)?.value !== `${user.id}:${product}`) {
    supabaseResponse.cookies.set(LAST_PRODUCT_COOKIE, `${user.id}:${product}`, {
      httpOnly: true,
      sameSite: 'lax',
      secure: request.nextUrl.protocol === 'https:',
      path: '/',
      maxAge: 60 * 60 * 24 * 90,
    })
  }

  return supabaseResponse
}
