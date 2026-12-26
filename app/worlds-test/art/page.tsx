'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useArt } from '@/components/course/LowPoly'
import { HouseIcon } from '@/components/course/ShopArt'
import { TILT } from '@/components/course/mapBuildings'
import { css, groundTile, landscape, picture, sized, type Scenery } from '@/components/worlds/areaArt'
import { domainArt, flagArt } from '@/components/worlds/domainArt'
import { HANG, doorEl, houseArt } from '@/components/worlds/houseArt'
import { prizeArt } from '@/components/worlds/prizeArt'
import { gateArt, placeKit, postArt, postVars, toneOf } from '@/components/worlds/placeArt'
import { orbArt, templeArt } from '@/components/worlds/templeArt'
import MagicMeter from '@/components/worlds/MagicMeter'
import { SpellIcon } from '@/components/worlds/spellArt'
import Meter from '@/components/worlds/Meter'
import Vortex from '@/components/worlds/Vortex'
import '@/components/worlds/worlds.css'
import '@/components/worlds/area.css'
import { HOUSE_SHOPS, type HouseShop } from '@/lib/shop/config'
import { getWorld, type Domain } from '@/lib/worlds/content'
import { layout } from '@/lib/worlds/field'
import { SPELLS } from '@/lib/worlds/spells'
import { getPlace, type Place } from '@/lib/worlds/places'
import './art.css'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

/** גלריה (שער האישור של art/README.md): 14 המקומות זה אחרי זה, וכל אובייקט חדש ליד אובייקטים מאושרים. להסיר לפני השקה. */
const DOMAINS: [Domain, string][] = [['num', 'מספרים'], ['ops', 'פעולות'], ['frac', 'שברים (מכיתה ג׳)'], ['geo', 'צורות'], ['meas', 'מדידות'], ['data', 'נתונים']]
const W = 240, H = 200, FOOT = { x: 112, y: 168 }, INSIDE = 540
const world = getWorld(2)!, PLACES = world.places.map(getPlace), MEADOW = PLACES[0]

/** הילד בבגדים שמתחילים איתם */
const BARE = {}
type Paint = (LP: any) => Scenery
const DOOR = { x: 108, y: 205 }
const on = (LP: any, place: Place, flat: Scenery['flat']): Scenery => ({ flat, live: [], patches: [], ground: css(toneOf(LP, place, place.ground)), shadow: place.shadow })
const alone = (make: (LP: any) => any): Paint => LP => on(LP, MEADOW, [{ pic: picture(LP, make(LP), 3), ...FOOT }])
/** כל מה שגדל במקום, בשורה אחת על הקרקע שלו */
const row = (place: Place): Paint => LP => {
  const kit = placeKit(LP, place, 2), things = [place.landmark, ...place.sights, ...place.tall, ...place.low, ...place.bunch]
  let x = 14
  return on(LP, place, things.map(t => { const pic = kit.pic(t, 3), at = x - pic.box.x0; x += pic.box.x1 - pic.box.x0 + 22; return { pic, x: at, y: 160 } }))
}
/** כמו בטלפון: דמות אחת במסך */
const STEP = 620, wide = (place: Place) => STEP * (place.blocks.length + .2)
const inside = (place: Place, i: number): Paint => LP => {
  const { scene } = landscape(LP, layout(place.blocks.map((_, n) => String(n)), 200, INSIDE - 44, 0, place.blocks.length, STEP), INSIDE, place, 1.5, i * 2 + 1).slice(0, wide(place))
  return { ...scene, flat: [...scene.flat, ...scene.live.sort((a, b) => a.foot - b.foot)], live: [] }
}

export default function ArtPage() {
  const LP = useArt()
  return (
    <main className="g-page" style={postVars(LP)}>
      <h1>הארט של מפת העולם</h1>
      <p>14 המקומות לפי סדר המפה, וכל מה שנבנה בשבילם. יפתח עוד לא ראה.</p>
      {PLACES.map((p, i) => (
        <section key={p.id} id={p.id}>
          <h2>{i + 1}. {p.name}: {world.areas.slice(i * 2, i * 2 + 2).map((a, n) => <span key={a.id}>{n > 0 && ', '}<Link href={`/worlds-test?area=${a.id}`}>{a.name}</Link></span>)}</h2>
          <Card name="בתוך האזור" paint={inside(p, i)} w={wide(p)} h={INSIDE} k={1.5} />
          <Card name="ציון הדרך והצמחייה" paint={row(p)} w={760} h={190} />
        </section>
      ))}
      <h2>בית שהוא חנות</h2>
      <p>אותו בית בכל העולמות, ורק השלט משתנה. יפתח עוד לא ראה. הבית הרגיל, בסוף, מאושר מהספרייה.</p>
      <div className="g-houses">
        {HOUSE_SHOPS.map(s => <HouseCard key={s.slot} shop={s} />)}
        <HouseCard shop={HOUSE_SHOPS[0]} open />
        <Card name="בית רגיל (מאושר)" paint={LP => on(LP, MEADOW, [{ pic: picture(LP, sized(LP, size => LP.make.house({ size, seed: 2 }), 170), 3), ...DOOR }])} w={300} h={230} />
      </div>
      <h2>המקדש ומד הקסם</h2>
      <p>המקדש נבנה לפי מקדש המדרגות של הספרייה, בגובה כפול (ה21). כדור הקסם והמד חדשים. יפתח עוד לא ראה.</p>
      <div className="g-houses">
        <Card name="המקדש שמופיע כשהמד מלא" paint={LP => on(LP, MEADOW, [{ pic: picture(LP, templeArt(LP), 3), x: 150, y: 455 }])} w={300} h={480} />
        <Card name="כדור הקסם" paint={alone(LP => orbArt(LP))} />
        {LP && [false, true].flatMap(tall => [3, 7, 10].map(n => (
          <figure key={`${tall}${n}`} className="g-card"><div style={{ position: 'relative', width: 300, height: 210 }}><MagicMeter LP={LP} n={n} max={10} tall={tall} onTemple={n === 10 ? () => {} : undefined} /></div><figcaption>{n} מתוך 10, {tall ? 'עומד' : 'שוכב'}</figcaption></figure>
        )))}
      </div>
      <h2>הקסמים של הילד</h2>
      <p>הסמלים שבספר הקסמים: גדול כמו בבחירה, קטן כמו ברשימה, ואחרי שהפך לזהב. החפצים הם אלה שעפים בקרב, בצבעי הבגדים של הילד. יפתח עוד לא ראה.</p>
      <div className="g-spells">
        {LP && SPELLS.map(({ id, name }) => (
          <figure key={id} className="g-card"><div><SpellIcon LP={LP} look={BARE} id={id} /><SpellIcon LP={LP} look={BARE} id={id} px={44} /><SpellIcon LP={LP} look={BARE} id={id} gold /></div><figcaption>{name}</figcaption></figure>
        ))}
      </div>
      <h2>השער, השלט והדגל</h2>
      <div className="g-grid">
        <Card name="פורטל סגור" paint={alone(LP => gateArt(LP, 34, 58, TILT))}><span className="g-portal"><Vortex /></span></Card>
        <Card name="פורטל פתוח" paint={alone(LP => gateArt(LP, 34, 58, TILT))}><span className="g-portal" data-open><Vortex /></span></Card>
        <Card name="המוט של השלט" paint={alone(LP => sized(LP, size => postArt(LP, size), 120))} />
        <Card name="דגל לאזור שהושלם" paint={alone(LP => flagArt(LP, 110))} />
        {[[0, 9], [4, 9], [9, 9]].map(([n, max]) => (
          <figure key={n} className="g-card g-sign"><div><span className="w-board w-sign"><span>המבנה העשרוני</span><Meter n={n} max={max} /></span></div><figcaption>{n} מתוך {max} שיעורים</figcaption></figure>
        ))}
      </div>
      <h2>מבנה לכל תחום</h2>
      <div className="g-grid">{DOMAINS.map(([d, name]) => <Card key={d} name={name} paint={alone(LP => domainArt(LP, d, 125))} />)}</div>
      <h2>מאושרים מהספרייה, להשוואה</h2>
      <div className="g-grid">
        <Card name="מטמון: מטבע" paint={alone(LP => prizeArt(LP, 'coin', .45))} />
        <Card name="מטמון: יהלום" paint={alone(LP => prizeArt(LP, 'gem', .3))} />
        <Card name="בית" paint={alone(LP => LP.make.house({ size: 84, seed: 2 }))} />
        <Card name="מגדל" paint={alone(LP => LP.make.tower({ size: 120, seed: 2 }))} />
        <Card name="תיבה" paint={alone(LP => LP.make.chest({ size: 110, open: 0 }))} />
        <Card name="אורן" paint={alone(LP => LP.make.pine({ size: 130, seed: 3 }))} />
      </div>
    </main>
  )
}

/** הבית כמו באזור: התמונה, הדלת והשלט */
function HouseCard({ shop, open }: { shop: HouseShop; open?: boolean }) {
  const LP = useArt(), door = useRef<HTMLSpanElement>(null)
  useEffect(() => { if (LP) doorEl(LP, door.current!, 1) }, [LP])
  return (
    <Card name={open ? `${shop.name}, הדלת פתוחה` : shop.name} paint={LP => on(LP, MEADOW, [{ pic: picture(LP, houseArt(LP), 3), ...DOOR }])} w={300} h={230}>
      <span className="a-house" data-open={open || undefined} style={{ left: DOOR.x, top: DOOR.y, '--sc': 1 } as React.CSSProperties}><span ref={door} className="a-door" /><span className="a-tag" style={{ left: HANG.x, top: HANG.y }}><HouseIcon shop={shop} /></span></span>
    </Card>
  )
}

/** מצויר רק כשמגיעים אליו בגלילה */
function Card({ name, paint, w = W, h = H, k = 2, children }: { name: string; paint: Paint; w?: number; h?: number; k?: number; children?: React.ReactNode }) {
  const LP = useArt(), box = useRef<HTMLDivElement>(null), draw = useRef(paint), [near, setNear] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true) }, { rootMargin: '400px' })
    io.observe(box.current!)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (LP && near) box.current!.replaceChildren(groundTile(draw.current(LP), 0, 0, w, h, k))
  }, [LP, near, w, h, k])
  return <figure className="g-card"><div className="g-pic"><div ref={box} style={{ aspectRatio: `${w}/${h}` }} />{children}</div><figcaption>{name}</figcaption></figure>
}
