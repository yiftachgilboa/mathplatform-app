import { loginHref } from '@/lib/safe-next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { adminClient } from '@/lib/course/admin'
import type { Look } from '@/lib/shop/config'
import SelectChildClient from './SelectChildClient'

export default async function SelectChildPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect(loginHref('/select-child'))

  const { data: profile } = await supabase
    .from('profiles')
    .select('access_code')
    .eq('id', user.id)
    .single()

  // הדמות של כל ילד: דמות הבסיס + מה שלבש בחנות (במקום האימוג׳י)
  const { data: kids } = await supabase.from('children').select('id').eq('parent_id', user.id)
  const ids = (kids ?? []).map(k => k.id)
  const { data: shops } = ids.length
    ? await adminClient().from('child_shop').select('child_id, look').in('child_id', ids)
    : { data: [] }
  const looks: Record<string, Look> = Object.fromEntries((shops ?? []).map(r => [r.child_id, (r.look ?? {}) as Look]))

  return (
    <SelectChildClient
      userEmail={user.email ?? null}
      accessCode={profile?.access_code ?? null}
      looks={looks}
    />
  )
}
