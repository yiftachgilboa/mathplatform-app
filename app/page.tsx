import { redirect } from 'next/navigation'

// Supabase חוזר לכתובת הבסיס עם ?code כשה-redirectTo לא ברשימה המותרת — ממשיכים ל-callback
export default async function Home({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams
  if (code) redirect(`/auth/callback?code=${encodeURIComponent(code)}`)
  redirect('/login')
}
