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
