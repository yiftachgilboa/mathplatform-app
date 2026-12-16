'use client'
import { useEffect, useRef, useState } from 'react'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */
let loading: Promise<any> | null = null
/** טוען את ספריית הארט פעם אחת (public/art/lowpoly.js, נבנה ב-npm run build-practices) */
export function loadArt(): Promise<any> {
  const w = window as any
  if (w.LP) return Promise.resolve(w.LP)
  loading ??= new Promise((res, rej) => {
    const s = document.createElement('script')
    s.src = '/art/lowpoly.js'; s.async = true
    s.onload = () => { w.LP['useTheme']('day'); res(w.LP) }
    s.onerror = () => { loading = null; s.remove(); rej(new Error('lowpoly.js')) }
    document.head.appendChild(s)
  })
  return loading
}

/** הספרייה כשהיא מוכנה, אחרת null */
export function useArt(): any {
  const [art, setArt] = useState<any>(null)
  useEffect(() => {
    let dead = false
    loadArt().then(LP => { if (!dead) setArt(LP) }).catch(() => { /* בלי הספרייה — בלי ציור, העמוד עובד */ })
    return () => { dead = true }
  }, [])
  return art
}

/** מסגרת ״x y w h״ ← מספרים */
export const boxOf = (vb: string) => vb.split(' ').map(Number)

/**
 * מצייר אובייקט לתוך <div> על canvas, באותו מנוע של המשחקים (LP.surface): לא מאות מצולעי SVG שהדפדפן מסדר מחדש בכל פריים.
 * all = הכול, face = רק הפנים (הגוף האחרון נשאר). stop = בסיום.
 */
export function painter(LP: any, el: HTMLElement, tilt: number, vb: string) {
  const box = boxOf(vb), cam = LP.camera({ a: tilt })
  el.style.aspectRatio = `${box[2]} / ${box[3]}`
  const sf = LP.surface(el, box)
  let list: any[] = []
  const face = (o: any) => sf.draw(list, o.face ? LP.face(o, cam) : '', performance.now())
  const all = (o: any) => { list = LP.facets(o, cam); face(o) }
  return { all, face, stop: sf.stop as () => void }
}

/**
 * אובייקט חי מהספרייה: build(LP, t) → אובייקט. run = מצויר שוב ושוב (עד until שניות), אחרת פריים אחד.
 * משנים dep כדי לצייר מחדש.
 */
export default function LowPoly({ build, viewBox, tilt, run = false, until, fps = 20, dep, label, className }: {
  build: (LP: any, t: number) => any
  viewBox: (LP: any) => string
  tilt: number; run?: boolean; until?: number; fps?: number; dep: string; label?: string; className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const fns = useRef({ build, viewBox })
  useEffect(() => { fns.current = { build, viewBox } })

  useEffect(() => {
    let raf = 0, dead = false, stop = () => {}
    loadArt().then(LP => {
      const el = ref.current
      if (dead || !el) return
      const paint = painter(LP, el, tilt, fns.current.viewBox(LP))
      stop = paint.stop
      const draw = (t: number) => paint.all(fns.current.build(LP, t))
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!run || still) { draw(run && until != null ? until : 0); return }
      draw(0)
      const t0 = performance.now()
      let last = t0
      const loop = (now: number) => {
        const t = (now - t0) / 1000
        if (until != null && t >= until) { draw(until); return }
        if (now - last >= 1000 / fps - 2) { last = now; draw(t) }
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)
    }).catch(() => { /* ראו useArt */ })
    return () => { dead = true; cancelAnimationFrame(raf); stop() }
  }, [dep, run, until, fps, tilt])

  return <div ref={ref} className={className}
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ position: 'relative', display: 'block', aspectRatio: '100 / 120' }} />
}
