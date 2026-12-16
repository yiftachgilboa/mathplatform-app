import { redirect } from 'next/navigation'

// Supabase חוזר לכתובת הבסיס עם ?code כשה-redirectTo לא ברשימה המותרת — ממשיכים ל-callback
export default async function Home({ searchParams }: { searchParams: Promise<{ code?: string; next?: string }> }) {
  const { code, next } = await searchParams
  if (code) {
    const query = new URLSearchParams({ code })
    if (next) query.set('next', next)
    redirect(`/auth/callback?${query}`)
  }
  redirect('/start')
}
