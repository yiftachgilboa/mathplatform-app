'use client'
import { useRouter } from 'next/navigation'
import AreaScene from '@/components/worlds/AreaScene'
import { getWorld, stationsOf } from '@/lib/worlds/content'
import { useTestProgress } from '@/lib/worlds/testProgress'

/** זמני: אב־הטיפוס של אזור (״ישר המספרים״) בלי כניסה ובלי שרת. ההתקדמות נשמרת בדפדפן הזה בלבד. להסיר לפני השקה. */
const world = getWorld(2)!, turn = world.areas.findIndex(a => a.id === 'g2-area-line'), area = world.areas[turn], stations = stationsOf(world, area)

const LOOK = {}

export default function AreaTestPage() {
  const router = useRouter()
  const { stars, played, coins, onPlayed } = useTestProgress()
  return (
    <AreaScene area={area} stations={stations} turn={turn} biome={world.biome} childId="worlds-test" look={LOOK} coins={coins} stars={stars} played={played}
      onPlayed={onPlayed} onExit={() => router.push('/worlds-test')} />
  )
}
