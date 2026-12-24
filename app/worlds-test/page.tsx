'use client'
import { Suspense, useCallback, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import AreaScene from '@/components/worlds/AreaScene'
import WorldScreen from '@/components/worlds/WorldScreen'
import { SHOP, mockShop, type ShopState } from '@/lib/shop/config'
import { getWorld, stationsOf } from '@/lib/worlds/content'
import { useTestProgress } from '@/lib/worlds/testProgress'

/** זמני: העולם בלי כניסה ובלי שרת, ההתקדמות נשמרת בדפדפן הזה בלבד. להסיר לפני השקה. */
function World() {
  const [grade, setGrade] = useState(2)
  const { stars, played, coins, onPlayed, setCoins } = useTestProgress()
  const [bought, setBought] = useState<ShopState>({ coins: SHOP.startCoins, look: {}, pending: null, gifts: 0, started: true })
  const shop = useMemo(() => ({ ...bought, coins }), [bought, coins])
  const onShop = useCallback(async (a: { action: string; box?: string; take?: boolean }) => {
    const { result, shop: next } = mockShop(shop, a)
    setBought(next); setCoins(next.coins)
    return { result, shop: next }
  }, [shop, setCoins])

  // האזור הפתוח הוא חלק מהכתובת, ולכן גם ״חזרה״ של הטלפון מחזירה למפה
  const router = useRouter(), open = useSearchParams().get('area'), world = getWorld(grade)!
  const turn = world.areas.findIndex(a => a.id === open), area = world.areas[turn]
  const [last, setLast] = useState(area?.id ?? 'g2-area-place'), pushed = useRef(false)
  const enter = (id: string) => { setLast(id); pushed.current = true; router.push(`?area=${id}`) }
  const exit = () => { if (pushed.current) router.back(); else router.replace('/worlds-test'); pushed.current = false }

  if (area) return (
    <AreaScene key={area.id} area={area} stations={stationsOf(world, area)} turn={turn} biome={world.biome} childId="worlds-test" look={shop.look} coins={shop.coins} stars={stars} played={played}
      onPlayed={onPlayed} onExit={exit} />
  )
  return (
    <WorldScreen key={grade} world={world} childId="worlds-test" childName="בודק" stars={stars} lastArea={last}
      shop={shop} onShop={onShop} onGrade={setGrade} onStart={enter} />
  )
}

export default function WorldsTestPage() {
  return <Suspense><World /></Suspense>
}
