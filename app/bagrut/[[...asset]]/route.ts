import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { createClient } from '@/lib/supabase/server'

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
  _request: Request,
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
  if (!user) {
    return new Response(null, {
      status: 307,
      headers: { ...privateHeaders, Location: '/login?next=%2Fbagrut' },
    })
  }

  // A file URL keeps the original practice page's relative asset URLs under /bagrut.
  if (!asset.length) {
    return new Response(null, {
      status: 307,
      headers: { ...privateHeaders, Location: '/bagrut/index.html' },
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
