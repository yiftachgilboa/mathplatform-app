'use client'
import { useEffect, useRef } from 'react'
import { useArt } from '@/components/course/LowPoly'
import { PORTAL } from '@/components/course/mapArt'
import { groundColors, groundTile, picture, scenery, type Scenery } from '@/components/worlds/areaArt'
import { domainArt, flagArt, portalStones } from '@/components/worlds/domainArt'
import type { Domain } from '@/lib/worlds/content'
import { layout } from '@/lib/worlds/field'
import './art.css'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

/** גלריה (שער האישור של art/README.md): הארט החדש של מפת העולם ליד אובייקטים מאושרים מהספרייה, באותו גודל ועל אותה קרקע. להסיר לפני השקה. */
const DOMAINS: [Domain, string][] = [['num', 'מספרים'], ['ops', 'פעולות'], ['frac', 'שברים (מכיתה ג׳)'], ['geo', 'צורות'], ['meas', 'מדידות'], ['data', 'נתונים']]
const BARRIERS = ['סלעים', 'נחל וגשר', 'גדר', 'סבך']
const W = 240, H = 200, FOOT = { x: 112, y: 168 }

type Paint = (LP: any) => Scenery
const alone = (...make: ((LP: any) => any)[]): Paint => LP => ({
  flat: make.map(m => ({ pic: picture(LP, m(LP), 3), ...FOOT })), live: [], path: new Path2D(), road: 0, patches: [], colors: groundColors(LP, 'forest'),
})

export default function ArtPage() {
  return (
    <main className="g-page">
      <h1>הארט של מפת העולם</h1>
      <p>אושר על ידי Claude בהסמכה של יפתח. יפתח עוד לא ראה אותו.</p>
      <h2>חדש: מבנה לכל תחום</h2>
      <div className="g-grid">{DOMAINS.map(([d, name]) => <Card key={d} name={name} paint={alone(LP => domainArt(LP, d, 125))} />)}</div>
      <h2>הפורטל והדגל</h2>
      <div className="g-grid">
        <Card name="הפורטל הקיים, ואבנים חדשות בבסיס" paint={alone(LP => portalStones(LP, 100))}><span className="g-portal">{PORTAL}</span></Card>
        <Card name="חדש: דגל לאזור שהושלם" paint={alone(LP => flagArt(LP, 110))} />
      </div>
      <h2>המבנים שחוסמים באזור (נבנו במ2 מהספרייה)</h2>
      <div className="g-grid">{BARRIERS.map((name, i) => <Card key={name} name={name} x0={300 + i * 340 - W / 2} paint={LP => {
        const s = scenery(LP, layout(BARRIERS, 20, H - 20), H, 'forest', 2, 1)
        return { ...s, flat: [...s.flat, ...s.live.sort((a, b) => a.foot - b.foot)], live: [] }
      }} />)}</div>
      <h2>מאושרים מהספרייה, להשוואה</h2>
      <div className="g-grid">
        <Card name="בית" paint={alone(LP => LP.make.house({ size: 84, seed: 2 }))} />
        <Card name="מגדל" paint={alone(LP => LP.make.tower({ size: 120, seed: 2 }))} />
        <Card name="תיבה" paint={alone(LP => LP.make.chest({ size: 110, open: 0 }))} />
        <Card name="אורן" paint={alone(LP => LP.make.pine({ size: 130, seed: 3 }))} />
      </div>
    </main>
  )
}

function Card({ name, paint, x0 = 0, children }: { name: string; paint: Paint; x0?: number; children?: React.ReactNode }) {
  const LP = useArt(), box = useRef<HTMLDivElement>(null), draw = useRef(paint)
  useEffect(() => {
    if (LP) box.current!.replaceChildren(groundTile(draw.current(LP), x0, 0, W, H, 2))
  }, [LP, x0])
  return <figure className="g-card"><div className="g-pic"><div ref={box} />{children}</div><figcaption>{name}</figcaption></figure>
}
