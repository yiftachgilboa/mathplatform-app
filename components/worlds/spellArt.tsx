'use client'
import { useLayoutEffect, useRef } from 'react'
import makeSpells from '@/public/practices/kidodo-spells.js'
import { tone } from '@/lib/shop/client'
import type { Look } from '@/lib/shop/config'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט והקסמים הם JS רגיל */

/** צלילים רכים לקסם במקדש. בקרב יש לכל קסם צליל משלו, והם שייכים למשחק */
const PLAY: Record<string, () => void> = {
  charge: () => [262, 330, 392, 523].forEach((f, i) => tone(f, .3, 'sine', .04, i * .12)),
  shield: () => [660, 880, 1320].forEach((f, i) => tone(f, .35, 'triangle', .04, i * .05)),
  sparkle: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, .2, 'triangle', .03, i * .09)),
  hearts: () => [784, 988, 1175].forEach((f, i) => tone(f, .25, 'triangle', .04, i * .1)),
  thud: () => tone(90, .25, 'sine', .1),
  quake: () => tone(65, .6, 'triangle', .08),
  bolt: () => tone(180, .2, 'square', .025),
}
for (const name of ['whoosh', 'wind', 'goo', 'bubbles', 'lamp', 'storm', 'fire']) PLAY[name] = () => tone(240, .45, 'sine', .05)

let made: { LP: any; spells: any } | null = null
/** הקסמים מצוירים בחפצים שנשמרים, ולכן יש רק עותק אחד לעמוד */
export function spellKit(LP: any): any {
  if (made?.LP !== LP) made = { LP, spells: makeSpells(LP, (name: string) => PLAY[name]?.()) }
  return made!.spells
}
/** קסם אחד של הילד, בצבעים של מה שהוא לובש */
export const spellOf = (LP: any, look: Look, id: string, gold: boolean) => spellKit(LP).hero(look, { known: [id], gold: gold ? [id] : [] })[id]

/** הסמל של קסם, בגודל שקובע ה-CSS */
export function SpellIcon({ LP, look, id, gold = false, px = 96 }: { LP: any; look: Look; id: string; gold?: boolean; px?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const cv = ref.current!, n = Math.round(px * Math.min(2, window.devicePixelRatio || 1))
    cv.width = cv.height = n
    spellKit(LP).icon(cv.getContext('2d'), id, spellOf(LP, look, id, gold), n / 2, n / 2, n * .96)
  }, [LP, look, id, gold, px])
  return <canvas ref={ref} className="t-icon" aria-hidden />
}

/**
 * הסמל של קסם מוטבע בעור או בקלף: צללית כהה חצי שקופה בלי צבע, שהפאות עוד נראות בה, עם צל בקצה אחד ואור בקצה השני.
 */
export function Stamp({ LP, look, id, px, paper = false, style }: { LP: any; look: Look; id: string; px: number; paper?: boolean; style?: React.CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const cv = ref.current!, n = Math.max(1, Math.round(px * Math.min(2, window.devicePixelRatio || 1))), d = Math.max(1, n / 90)
    const sheet = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c.getContext('2d', { willReadFrequently: true })! }
    cv.width = cv.height = n
    const icon = sheet()
    spellKit(LP).icon(icon, id, spellOf(LP, look, id, false), n / 2, n / 2, n * .9)
    const { data } = icon.getImageData(0, 0, n, n)
    /** צללית בצבע אחד. alpha מקבל כמה הנקודה בהירה בציור המקורי */
    const cut = (rgb: number[], alpha: (light: number) => number) => {
      const c = sheet(), out = c.createImageData(n, n)
      for (let i = 0; i < data.length; i += 4) { out.data.set(rgb, i); out.data[i + 3] = data[i + 3] * alpha((data[i] * .3 + data[i + 1] * .59 + data[i + 2] * .11) / 255) }
      c.putImageData(out, 0, 0)
      return c
    }
    const ink = paper ? [58, 32, 12] : [8, 4, 12], g = cv.getContext('2d')!, solid = cut([0, 0, 0], () => 1).canvas
    /** רק הקצה: הצללית בלי העותק שלה שזז ב-(x, y) */
    const rim = (rgb: number[], a: number, x: number, y: number) => { const c = cut(rgb, () => a); c.globalCompositeOperation = 'destination-out'; c.drawImage(solid, x, y); return c.canvas }
    g.drawImage(rim(paper ? [255, 246, 220] : [255, 255, 255], paper ? .75 : .34, -d, -d), d, d)
    g.drawImage(cut(ink, light => (paper ? .3 : .36) + (paper ? .42 : .44) * (1 - light)).canvas, 0, 0)
    g.drawImage(rim(ink, .5, d * 1.4, d * 1.4), 0, 0)
  }, [LP, look, id, px, paper])
  return <canvas ref={ref} className="t-stamp" aria-hidden style={style} />
}
