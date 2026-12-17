import EntryShell from '@/components/course/EntryShell'
import { getCourse, allCourseIds } from '@/lib/course/content'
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

  const course = getCourse(allCourseIds()[0])!
  return (
    <EntryShell kid={course.avatars[0].img} title="לאן תרצו להיכנס?" footer={<Link href="/login">כניסה לחשבון</Link>}>
      <nav aria-label="אזורי לימוד" className="course-entry-form">
        {(Object.keys(productPaths) as Product[]).map(product => (
          <Link key={product} href={productPaths[product]} prefetch={false} className="press c-light course-entry-tile">
            {productLabels[product]}
          </Link>
        ))}
        <Link href="/grade-7" prefetch={false} className="press c-light course-entry-tile">
          מתמטיקה לכיתה ז׳
        </Link>
        <Link href="/grade-8" prefetch={false} className="press c-light course-entry-tile">
          מתמטיקה לכיתה ח׳
        </Link>
      </nav>
    </EntryShell>
  )
}
