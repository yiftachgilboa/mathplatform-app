'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import AreaScene from '@/components/worlds/AreaScene'
import { SHOP } from '@/lib/shop/config'
import { getWorld, stationsOf } from '@/lib/worlds/content'

/** זמני: אב־הטיפוס של אזור (״ישר המספרים״) בלי כניסה ובלי שרת. המעברים הפתוחים נשמרים רק בזיכרון הדף. להסיר לפני השקה. */
const world = getWorld(2)!, turn = world.areas.findIndex(a => a.id === 'g2-area-line'), area = world.areas[turn], stations = stationsOf(world, area)

export default function AreaTestPage() {
  const router = useRouter()
  const [played, setPlayed] = useState<string[]>([])
  return (
    <AreaScene area={area} stations={stations} turn={turn} biome={world.biome} look={{}} coins={SHOP.startCoins} played={played}
      onPlayed={id => setPlayed(p => (p.includes(id) ? p : [...p, id]))} onExit={() => router.push('/worlds-test')} />
  )
}
