'use client'

import { useEffect } from 'react'

// כלל לכל האפליקציה: מה שקרוב (כפתורים, שלבים, כרטיסי שיעור, הדמות, החנות והקופסאות) קופץ קפיצה קטנה ורכה
// כשהעכבר (או אצבע) נכנס אליו. אותה קפיצה כמו ב-KidodoHop של המשחקים (public/practices/kidodo-practice.js).
// מסמנים אלמנט חדש ב-data-hop (או שהוא כבר .press); data-hop="child" = קופץ הילד הראשון שלו.
// הקפיצה מתווספת על ה-transform שלו (composite: add), כך שהיא לא נלחמת ב-hover או באנימציה קיימת.
const NEAR = '[data-hop], .press, .s-box, .s-open, [role="tab"]'

type Hopping = HTMLElement & { _hop?: Animation }

function hop(el: Hopping) {
  if (!el.animate || el._hop?.playState === 'running') return
  const h = el.getBoundingClientRect().height || 40, up = Math.max(3, Math.min(10, h * 0.07))
  el._hop = el.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-up}px) scale(1.02,.985)`, offset: 0.38 },
    { transform: 'translateY(1px) scale(1.01,.99)', offset: 0.75 }, { transform: 'translateY(0)' }],
  { duration: 560, easing: 'cubic-bezier(.3,.6,.4,1)', composite: 'add' })
}

export default function HoverHop() {
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    const over = (e: PointerEvent) => {
      if (still.matches) return
      const host = (e.target as Element | null)?.closest?.(NEAR) as Hopping | null
      if (!host || (e.relatedTarget instanceof Node && host.contains(e.relatedTarget))) return  // רק בכניסה אליו
      if ((host as HTMLButtonElement).disabled || (e.buttons && e.pointerType === 'mouse')) return
      hop(host.dataset.hop && host.dataset.hop !== 'self' ? (host.firstElementChild as Hopping) || host : host)
    }
    document.addEventListener('pointerover', over, true)
    return () => document.removeEventListener('pointerover', over, true)
  }, [])
  return null
}
