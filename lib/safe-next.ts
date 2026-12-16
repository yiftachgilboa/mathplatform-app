export function safeNext(next: unknown, fallback = '/start'): string {
  if (typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//') || /[\\\x00-\x20\x7f]/.test(next)) return fallback
  const origin = 'https://mathplatform.invalid'
  try {
    const url = new URL(next, origin)
    if (url.origin !== origin || url.pathname.startsWith('//')) return fallback
    const pathname = decodeURIComponent(url.pathname).replace(/\/+$/, '')
    if (pathname === '/login' || pathname === '/course/login' || pathname === '/bagrut/login' || pathname.startsWith('/auth/')) return fallback
    return url.pathname + url.search + url.hash
  } catch {
    return fallback
  }
}

export function loginHref(next: string) {
  return '/login?' + new URLSearchParams({ next: safeNext(next) })
}

export function savedLoginDestination(cookie: string | undefined) {
  if (!cookie) return null
  if (cookie.startsWith('/')) return cookie
  try {
    return decodeURIComponent(cookie)
  } catch {
    return null
  }
}
