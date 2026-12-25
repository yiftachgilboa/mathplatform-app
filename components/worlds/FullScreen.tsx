import { useCallback, useEffect, useState } from 'react'
import { WORLD_UI } from '@/lib/worlds/content'
import { EnlargeIcon, ShrinkIcon } from '@/components/course/PracticeStage'

/** מסך מלא פתוח. w ו-h = הגודל של השלב לפני שהוא נפתח: לפיו נקבעת מהירות ההליכה באזור */
export type Full = { w: number; h: number } | null

/** מסך מלא למפה ולאזור יחד, ולכן הוא נשאר גם כשנכנסים לאזור וכשחוזרים. אמיתי איפה שאפשר, ובאייפון שכבה על כל המסך.
 * מבקשים על כל הדף ולא על השלב, כי הקרב נפתח לידו, באותו גודל */
export function useFullScreen(stage: React.RefObject<HTMLElement | null>) {
  const [full, setFull] = useState<Full>(null)
  const toggle = useCallback(() => {
    if (full) { setFull(null); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); return }
    const { clientWidth: w, clientHeight: h } = stage.current!
    setFull({ w, h })
    document.documentElement.requestFullscreen?.().catch(() => {})
  }, [full, stage])
  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement) setFull(null) }
    document.addEventListener('fullscreenchange', onFs)
    return () => {
      document.removeEventListener('fullscreenchange', onFs)
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
  }, [])
  return { full, toggle }
}

export function FullButton({ on, toggle }: { on: boolean; toggle: () => void }) {
  const label = on ? WORLD_UI.shrink : WORLD_UI.enlarge
  return <button type="button" className="press c-practice-corner a-full" aria-label={label} title={label} onClick={toggle}>{on ? <ShrinkIcon /> : <EnlargeIcon />}</button>
}
