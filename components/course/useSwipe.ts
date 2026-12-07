'use client'
import { useRef, useState } from 'react'

/**
 * גרירה לרוחב: אצבע ימינה = הבא, שמאלה = הקודם (עמוד מימין לשמאל — הבא נכנס משמאל).
 * מחזיר מאזינים ו-style עם תזוזה קטנה בזמן הגרירה. לחיצה שמסיימת גרירה לא נחשבת לחיצה.
 */
export function useSwipe(onPrev?: () => void, onNext?: () => void) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null)
  const swiped = useRef(false)
  const [dx, setDx] = useState(0)
  const end = (e: React.PointerEvent) => {
    const s = start.current
    if (!s || s.id !== e.pointerId) return
    start.current = null
    const d = e.clientX - s.x
    setDx(0)
    if (Math.abs(d) < 40 || Math.abs(d) < Math.abs(e.clientY - s.y) * 1.3) return
    swiped.current = true
    setTimeout(() => { swiped.current = false }, 50)
    if (d > 0) onNext?.(); else onPrev?.()
  }
  return {
    onPointerDown: (e: React.PointerEvent) => { start.current = { x: e.clientX, y: e.clientY, id: e.pointerId } },
    onPointerMove: (e: React.PointerEvent) => {
      const s = start.current
      if (!s || s.id !== e.pointerId) return
      const d = e.clientX - s.x
      if (Math.abs(d) > Math.abs(e.clientY - s.y)) setDx(Math.max(-60, Math.min(60, (d > 0 ? onNext : onPrev) ? d * .5 : d * .15)))
    },
    onPointerUp: end,
    onPointerCancel: () => { start.current = null; setDx(0) },
    onClickCapture: (e: React.MouseEvent) => { if (swiped.current) { e.stopPropagation(); e.preventDefault() } },
    style: { touchAction: 'pan-y', transform: dx ? `translateX(${dx}px)` : undefined, transition: dx ? 'none' : 'transform .25s' } as React.CSSProperties,
  }
}
