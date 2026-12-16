import Link from 'next/link'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { LAST_PRODUCT_COOKIE, productLabels, productPaths, type Product } from '@/lib/product-navigation'

export default async function StartPage({ searchParams }: { searchParams: Promise<{ choose?: string }> }) {
  const { choose } = await searchParams
  if (choose !== '1') {
    const [account, previous] = (await cookies()).get(LAST_PRODUCT_COOKIE)?.value.split(':') ?? []
    if (previous === 'course' || previous === 'games' || previous === 'bagrut') {
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user?.id === account) redirect(productPaths[previous])
    }
  }

  return (
    <main dir="rtl" className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-6 px-6 py-12">
      <h1 className="text-3xl font-bold">לאן תרצו להיכנס?</h1>
      <nav aria-label="אזורי לימוד" className="grid gap-3">
        {(Object.keys(productPaths) as Product[]).map(product => (
          <Link key={product} href={productPaths[product]} prefetch={false}
            className="rounded-xl border border-current px-5 py-4 font-semibold">
            {productLabels[product]}
          </Link>
        ))}
      </nav>
      <Link href="/login" className="self-start underline">כניסה לחשבון</Link>
    </main>
  )
}
