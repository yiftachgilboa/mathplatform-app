import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { CHILD_COOKIE } from '@/lib/course/admin'
import { hasProductAccess } from '@/lib/product-access'
import { loginHref } from '@/lib/safe-next'
import { createClient } from '@/lib/supabase/server'

export default async function GamesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(loginHref('/games'))
  if (!(await hasProductAccess(user.id, 'games'))) redirect('/access/games')

  const { data: children, error } = await supabase.from('children').select('id').eq('parent_id', user.id)
  if (error) throw new Error('Failed to load learner profiles', { cause: error })
  if (children.length === 0) redirect('/onboarding?next=games')

  const active = (await cookies()).get(CHILD_COOKIE)?.value
  const child = children.find(item => item.id === active) ?? (children.length === 1 ? children[0] : null)
  redirect(child ? `/child/${child.id}` : '/select-child')
}
