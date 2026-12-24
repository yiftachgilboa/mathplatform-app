'use client'
import { useCallback, useState } from 'react'
import WorldScreen from '@/components/worlds/WorldScreen'
import { SHOP, mockShop, type ShopState } from '@/lib/shop/config'
import { getWorld } from '@/lib/worlds/content'

/** זמני: מסך הכיתה בלי כניסה ובלי שרת, הכול בזיכרון הדף. הכוכבים והתחנה האחרונה לדוגמה. להסיר לפני השקה. */
const STARS = { 'g2-read-words': 3, 'g2-read-digits': 3, 'g2-zero-digit': 1, 'g2-place-tens': 2 }

export default function WorldsTestPage() {
  const [grade, setGrade] = useState(2)
  const [shop, setShop] = useState<ShopState>({ coins: SHOP.startCoins, look: {}, pending: null, gifts: 0, started: true })
  const onShop = useCallback(async (a: { action: string; box?: string; take?: boolean }) => {
    const { result, shop: next } = mockShop(shop, a)
    setShop(next)
    return { result, shop: next }
  }, [shop])
  return (
    <WorldScreen key={grade} world={getWorld(grade)!} childId="worlds-test" childName="בודק" stars={STARS} lastStation="g2-place-tens"
      shop={shop} onShop={onShop} onGrade={setGrade} onStart={() => {}} />
  )
}
