import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { createClient } from '@/lib/supabase/server'

import { hasProductAccess } from '@/lib/product-access'
import { loginHref } from '@/lib/safe-next'

const contentTypes: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.webp': 'image/webp',
}

const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ asset?: string[] }> },
) {
  const { asset = [] } = await params
  const filename = asset[0] ?? 'index.html'
  const contentType = contentTypes[extname(filename)]
  if (asset.length > 1 || !/^[\w.-]+$/.test(filename) || !contentType) {
    return new Response(null, { status: 404, headers: privateHeaders })
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { pathname, search } = new URL(request.url)
  if (!user) {
    return new Response(null, {
      status: 307,
      headers: { ...privateHeaders, Location: contentType.startsWith('text/html') ? loginHref(pathname + search) : loginHref('/bagrut') },
    })
  }

  if (!(await hasProductAccess(user.id, 'bagrut'))) {
    return new Response(null, {
      status: 307,
      headers: { ...privateHeaders, Location: '/access/bagrut' },
    })
  }

  // A file URL keeps the original practice page's relative asset URLs under /bagrut.
  if (!asset.length) {
    return new Response(null, {
      status: 307,
      headers: { ...privateHeaders, Location: '/bagrut/index.html' + search },
    })
  }

  try {
    const file = await readFile(join(process.cwd(), 'content', 'bagrut', filename))
    return new Response(new Uint8Array(file), {
      headers: { ...privateHeaders, 'Content-Type': contentType },
    })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    return new Response(null, { status: 404, headers: privateHeaders })
  }
}
