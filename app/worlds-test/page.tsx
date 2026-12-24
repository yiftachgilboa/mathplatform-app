'use client'
import { Suspense, useCallback, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import AreaScene from '@/components/worlds/AreaScene'
import WorldScreen from '@/components/worlds/WorldScreen'
import { SHOP, mockShop, type ShopState } from '@/lib/shop/config'
import { getWorld, stationsOf, type Stars } from '@/lib/worlds/content'

/** זמני: העולם בלי כניסה ובלי שרת, הכול בזיכרון הדף. הכוכבים והאזור האחרון לדוגמה. להסיר לפני השקה. */
const STARS: Stars = { 'g2-read-words': 3, 'g2-read-digits': 3, 'g2-zero-digit': 1, 'g2-place-tens': 2, 'g2-add20': 3, 'g2-add20-break': 3, 'g2-sub20': 3, 'g2-sub20-break': 3 }

function World() {
  const [grade, setGrade] = useState(2)
  const [shop, setShop] = useState<ShopState>({ coins: SHOP.startCoins, look: {}, pending: null, gifts: 0, started: true })
  const onShop = useCallback(async (a: { action: string; box?: string; take?: boolean }) => {
    const { result, shop: next } = mockShop(shop, a)
    setShop(next)
    return { result, shop: next }
  }, [shop])
  const [played, setPlayed] = useState<string[]>(() => Object.keys(STARS))

  // האזור הפתוח הוא חלק מהכתובת, ולכן גם ״חזרה״ של הטלפון מחזירה למפה
  const router = useRouter(), open = useSearchParams().get('area'), world = getWorld(grade)!
  const turn = world.areas.findIndex(a => a.id === open), area = world.areas[turn]
  const [last, setLast] = useState(area?.id ?? 'g2-area-place'), pushed = useRef(false)
  const enter = (id: string) => { setLast(id); pushed.current = true; router.push(`?area=${id}`) }
  const exit = () => { if (pushed.current) router.back(); else router.replace('/worlds-test'); pushed.current = false }

  if (area) return (
    <AreaScene key={area.id} area={area} stations={stationsOf(world, area)} turn={turn} biome={world.biome} look={shop.look} coins={shop.coins} played={played}
      onPlayed={id => setPlayed(p => (p.includes(id) ? p : [...p, id]))} onExit={exit} />
  )
  return (
    <WorldScreen key={grade} world={world} childId="worlds-test" childName="בודק" stars={STARS} lastArea={last}
      shop={shop} onShop={onShop} onGrade={setGrade} onStart={enter} />
  )
}

export default function WorldsTestPage() {
  return <Suspense><World /></Suspense>
}
