import Link from 'next/link'
import { notFound } from 'next/navigation'
import { productLabels } from '@/lib/product-navigation'

export default async function ProductAccessPage({ params }: { params: Promise<{ product: string }> }) {
  const { product } = await params
  if (product !== 'games' && product !== 'bagrut') notFound()

  return (
    <main dir="rtl" className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-5 px-6 py-12">
      <h1 className="text-3xl font-bold">{productLabels[product]}</h1>
      <p>אין כרגע לחשבון הזה גישה לאזור הלימוד.</p>
      {product === 'bagrut' && <Link href="/bagrut/worksheets" className="underline">לדפי העבודה הפתוחים</Link>}
      <Link href="/start?choose=1" className="underline">בחירת אזור לימוד</Link>
    </main>
  )
}
