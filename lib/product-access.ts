import 'server-only'
import { adminClient } from '@/lib/course/admin'

const paidProducts = {
  games: { required: () => process.env.GAMES_REQUIRE_ENTITLEMENT === 'true', key: 'product:games' },
  bagrut: { required: () => process.env.BAGRUT_REQUIRE_ENTITLEMENT === 'true', key: 'product:bagrut' },
}

export async function hasProductAccess(userId: string, product: keyof typeof paidProducts) {
  const { required, key } = paidProducts[product]
  if (!required()) return true

  const { data, error } = await adminClient()
    .from('parent_access')
    .select('expires_at')
    .eq('parent_id', userId)
    .eq('access_key', key)

  if (error) throw new Error(`Failed to check ${product} access`, { cause: error })
  return data.some(grant => !grant.expires_at || Date.parse(grant.expires_at) > Date.now())
}
