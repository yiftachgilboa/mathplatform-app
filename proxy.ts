import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function proxy(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    // קבצים סטטיים (משחקי הקורס, SDK, צלילים, ארט) לא צריכים בדיקת התחברות — בלעדיה הם נטענים מהר יותר
    '/((?!_next/static|_next/image|favicon.ico|practices/|sdk/|sounds/|art/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|webmanifest)$).*)',
  ],
}
