'use client'
import { useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useMemo, useState } from 'react'
import WorldApp from '@/components/worlds/WorldApp'
import { SHOP, mockShop, type ShopState } from '@/lib/shop/config'
import { getWorld } from '@/lib/worlds/content'
import { TEST_CHILD, useTestProgress } from '@/lib/worlds/testProgress'

/** זמני: העולם בלי כניסה ובלי שרת, ההתקדמות נשמרת בדפדפן הזה בלבד. להסיר לפני השקה. */
function World() {
  // מי שהגיע מ״כל הנושאים״ בקורס חוזר לקורס האמיתי של אותו ילד
  const params = useSearchParams(), child = params.get('child')
  const [grade, setGrade] = useState(2)
  const { best, played, skipped, coins, onPlayed, onSkipped, onFound, setCoins } = useTestProgress()
  const [bought, setBought] = useState<ShopState>({ coins: SHOP.startCoins, look: {}, pending: null, gifts: 0, started: true })
  const shop = useMemo(() => ({ ...bought, coins }), [bought, coins])
  const onShop = useCallback(async (a: { action: string; box?: string; slot?: string; take?: boolean }) => {
    const { result, shop: next } = mockShop(shop, a)
    setBought(next); setCoins(next.coins)
    return { result, shop: next }
  }, [shop, setCoins])
  return (
    <WorldApp world={getWorld(grade)!} childId={TEST_CHILD} childName="בודק" best={best} played={played} skipped={skipped} lastArea="g2-area-place"
      links={{ course: child ? `/course?${new URLSearchParams({ child })}` : '/course/map-test', parent: '/course/report-test' }}
      quietMap={params.get('map') === 'new'} shop={shop} onPlayed={onPlayed} onSkipped={onSkipped} onFound={onFound} onShop={onShop} onGrade={setGrade} />
  )
}

export default function WorldsTestPage() {
  return <Suspense><World /></Suspense>
}
