'use client'
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { BOXES, GIFT_BOX, SHOP_UI, boxColor, boxPrice, houseShop, itemName, type PendingItem, type ShopState, type Slot } from '@/lib/shop/config'
import { cashRegister, tone, type ShopReply } from '@/lib/shop/client'
import { fill } from '@/lib/course/content'
import { speak } from '@/lib/course/speak'
import Hero, { useIdleAct, type HeroPose } from './Hero'
import { GiftChest, GiftChestStill, TapHand, chestBurst } from './GiftChest'
import { CoinIcon, HouseIcon, ItemArt } from './ShopArt'

type Phase = 'browse' | 'closed' | 'opening' | 'item'
type Action = { action: 'buy'; box: string; slot?: Slot } | { action: 'decide'; take: boolean } | { action: 'bonus' }

/** כמו לחיצה על ה-X */
export type ShopHandle = { close: () => void }

/**
 * החנות (גרסת בדיקת קונספט): שורת קופסאות הפתעה שגוללים, ולכל צבע מחיר משלו מתחת לקופסה.
 * בוחרים קופסה = משלמים (צליל קופה) ← התיבה מחכה (כמו במשחקים; אחרי 3 שניות יד מראה ללחוץ) ← נפתחת ← יוצא פריט בצבע הקופסה
 * ← וי (הדמות לובשת) או איקס (הפריט נעלם). אין מספיק מטבעות — המחיר אפור, ובלחיצה הדמות אומרת ללכת להשיג עוד מטבעות.
 * הפריט מוגרל ונשמר בשרת (shop.pending), כך שהילד לא בוחר פריט. דאבל־קליק על המטבעות = מטבעות לבדיקות (להסיר לפני השקה).
 * המסך לא מחכה לשרת: הקופסה מופיעה מיד והפריט מגיע ברקע; וי/איקס משפיעים מיד. הבקשות נשלחות זו אחרי זו.
 */
export default function Shop({ shop, first = false, only, ref, onAction, onClose }: {
  shop: ShopState
  /** כניסה ראשונה: הדמות אומרת לבחור קופסה (ויד אם לא בוחרים), ואחרי הקנייה הראשונה — יד על ה-X ו״בואו נתחיל את המסע״ */
  first?: boolean
  /** בית בעולמות: רק פריטים מהמקום הזה, והחנות ממלאת את האלמנט שהיא בתוכו ולא את כל המסך */
  only?: Slot
  ref?: React.Ref<ShopHandle>
  /** decide: העמוד מעדכן את הדמות מיד, עוד לפני התשובה */
  onAction: (a: Action) => Promise<ShopReply | null>
  onClose: () => void
}) {
  const ui = SHOP_UI
  const [phase, setPhase] = useState<Phase>('browse')   // תמיד נכנסים לקרוסלה
  const [box, setBox] = useState<string | null>(null)   // הקופסה שנקנתה (ואחריה חוזרים אליה)
  const [item, setItem] = useState<PendingItem | null>(null)
  const [tapped, setTapped] = useState(false)                                // לחצו לפתוח לפני שהפריט הגיע
  const [error, setError] = useState(false)
  const [pose, setPose] = useState<HeroPose>('wave')
  const act = useIdleAct(pose === 'stand')
  const [hand, setHand] = useState(false)
  const chest = useRef<HTMLButtonElement>(null)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const alive = useRef(true)
  const later = useCallback((fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)) }, [])
  // אין מספיק מטבעות: הדמות אומרת (בועה + הקראה, אם הדיבור לא מושתק) ללכת להשיג עוד
  const [say, setSay] = useState<string | null>(null)
  const sayStop = useRef<{ stop: (() => void) | null; t?: ReturnType<typeof setTimeout>; last: number }>({ stop: null, last: -1 })
  // הדמות אומרת משפט: בועה + הקראה (אם הדיבור לא מושתק). force = מחליף משפט שכבר נאמר
  const talk = useCallback((text: string, force = false) => {
    const s = sayStop.current
    if (!force && (s.stop || s.t)) return   // כבר אומרת
    s.stop?.(); clearTimeout(s.t); s.t = undefined
    // הבועה נשארת לפחות זמן קריאה, גם אם ההקראה נגמרה מהר (או לא הייתה)
    const until = performance.now() + Math.max(3500, text.length * 75)
    const done = () => { s.stop = null; s.t = setTimeout(() => { s.t = undefined; setSay(null) }, Math.max(900, until - performance.now())) }
    setSay(text); setPose('stand')
    let muted = false
    try { muted = localStorage.getItem('kidodo-guide-muted') === '1' } catch { /* */ }
    s.stop = muted ? null : speak(text, done)
    if (!s.stop) done()
  }, [])
  const tooPoor = useCallback(() => {
    tone(220, .15, 'sine', .07)
    const s = sayStop.current
    if (s.stop || s.t) return
    let i = Math.floor(Math.random() * SHOP_UI.poor.length)
    if (i === s.last) i = (i + 1) % SHOP_UI.poor.length
    s.last = i
    talk(SHOP_UI.poor[i])
  }, [talk])
  useEffect(() => () => { sayStop.current.stop?.(); clearTimeout(sayStop.current.t) }, [])

  useEffect(() => {
    const list = timers.current
    alive.current = true
    later(() => setPose('stand'), 2200)
    return () => { alive.current = false; list.forEach(clearTimeout) }
  }, [later])

  // כניסה ראשונה: 'pick' = עוד לא קנו (״תבחרו קופסה״, יד על הקופסה אחרי 5 שניות בלי בחירה); 'done' = הקנייה הראשונה נגמרה (יד על ה-X)
  const [guide, setGuide] = useState<'pick' | 'done' | null>(first ? 'pick' : null)
  const [boxHand, setBoxHand] = useState(false)
  useEffect(() => {
    if (!first) return
    const t = setTimeout(() => talk(SHOP_UI.firstPick), 700)
    return () => clearTimeout(t)
  }, [first, talk])
  const pickIdle = guide === 'pick' && phase === 'browse'
  useEffect(() => {
    if (!pickIdle) return
    const t = setTimeout(() => setBoxHand(true), 5000)
    return () => { clearTimeout(t); setBoxHand(false) }
  }, [pickIdle])

  // קופסה ששולמה ולא הוחלט עליה (הילד יצא באמצע): הבחירה הבאה כבר שולמה, בכל צבע
  const prepaid = !!shop.pending || !!shop.first
  const list = [
    ...(shop.gifts > 0 ? [{ id: GIFT_BOX, label: ui.giftName, color: boxColor(GIFT_BOX), price: 0, gift: true }] : []),
    ...BOXES.map(b => ({ id: b.id, label: fill(ui.boxName, { name: b.name }), color: b.color, price: prepaid ? 0 : boxPrice(b.id), gift: !!shop.first })),
  ]

  // בקשה אחת בכל פעם, לפי הסדר (קנייה לא תעקוף החלטה שעוד בדרך). onAction נקרא דרך ref כדי לקבל תמיד את הגרסה העדכנית
  const actRef = useRef(onAction)
  useEffect(() => { actRef.current = onAction })
  const send = (a: Action) => {
    const p = queue.current.then(() => actRef.current(a))
    queue.current = p.catch(() => {})
    return p.catch(() => null)
  }

  // יציאה אחרי שההפתעה נראתה = ויתור (אחרת אפשר היה לצאת ולהגריל שוב). לפני הפתיחה — הקופסה נשארת משולמת
  const close = () => {
    if (phase === 'item' || phase === 'opening') send({ action: 'decide', take: false })
    onClose()
  }
  const closeRef = useRef(close)
  useEffect(() => { closeRef.current = close })
  useImperativeHandle(ref, () => ({ close: () => closeRef.current() }), [])
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => { if (only) root.current?.focus({ preventScroll: true }) }, [only])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  async function buy(id: string) {
    if (phase !== 'browse') return
    setError(false); setBox(id); setItem(null); setTapped(false); setPhase('closed')
    if (!prepaid && boxPrice(id) > 0) cashRegister()   // התשלום — בבחירת הקופסה
    else { tone(523); tone(784, .22, 'triangle', .08, .1) }
    const r = await send({ action: 'buy', box: id, ...(only && { slot: only }) })
    if (!alive.current) return
    const got = r?.shop?.pending
    if (!got) { setPhase('browse'); setError(true); return }
    setBox(got.box); setItem(got)
  }

  // נפתחת כשלחצו וגם הפריט כבר כאן
  const ready = phase === 'closed' && tapped && !!item
  useEffect(() => {
    if (!ready) return
    setPhase('opening')
    const c = item!.color
    ;[392, 523, 659, 784, 1047].forEach((f, i) => tone(f, .2, 'triangle', .07, i * .07))
    later(() => chestBurst(chest.current, [c, '#ffffff', c, '#f2c431']), 60)
    later(() => setPhase('item'), 420)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- item קבוע כל עוד ready
  }, [ready, later])

  // הילד לא לוחץ 3 שניות → יד, כמו במשחקים
  const waiting = phase === 'closed' && !tapped
  useEffect(() => {
    if (!waiting) return
    const t = setTimeout(() => setHand(true), 3000)
    return () => { clearTimeout(t); setHand(false) }
  }, [waiting])

  function open() {
    if (phase !== 'closed' || tapped) return
    setTapped(true)
  }

  async function choose(take: boolean) {
    if (phase !== 'item') return
    setPhase('browse'); setItem(null)
    if (take) {
      setPose('cheer')
      ;[523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'triangle', .08, i * .1))
      later(() => setPose('stand'), 2200)
    } else tone(330, .2, 'sine', .07)
    if (guide === 'pick') {
      setGuide('done')
      later(() => talk(SHOP_UI.firstDone, true), take ? 1600 : 500)
    }
    const r = await send({ action: 'decide', take })
    if (alive.current && (!r || r.result === 'error')) setError(true)
  }

  const color = boxColor(box ?? ''), gift = box === GIFT_BOX, house = only && houseShop(only), title = house?.name ?? ui.title
  return (
    <div ref={root} className="s-shop" data-only={only} role="dialog" aria-modal={!only} aria-label={title} tabIndex={-1}>
      <div className="s-top">
        <button type="button" className="press s-close" onClick={close} aria-label={ui.close} title={ui.close}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
          {guide === 'done' && <TapHand />}
        </button>
        {house && <p className="s-name"><span><HouseIcon shop={house} /></span>{title}</p>}
        <CoinPill coins={shop.coins} onDoubleClick={() => { tone(988, .12); send({ action: 'bonus' }) }} />
      </div>

      <div className="s-body">
        <div className="s-mirror">{say && <p className="s-say" role="status">{say}</p>}<Hero look={shop.look} pose={act?.pose ?? pose} expression={act?.expression} label={ui.myHero} className="s-hero" /></div>

        <div className="s-stage">
          {phase === 'browse' ? (
            <Carousel list={list} start={box} coins={shop.coins} hint={boxHand} onBuy={buy} onPoor={tooPoor} />
          ) : (
            <div className="s-reveal">
             <div className="s-grow">
              <button ref={chest} type="button" className="s-open" data-phase={phase} data-tapped={tapped || undefined} onClick={open}
                disabled={phase !== 'closed'} aria-label={ui.open} autoFocus>
                <GiftChest color={color} gift={gift} open={phase !== 'closed'} />
                {hand && <TapHand />}
              </button>
              {phase === 'item' && item && (
                  <div className="s-choice">
                    <button type="button" className="press s-yes" onClick={() => choose(true)} aria-label={ui.take} title={ui.take}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    </button>
                    <div className="s-item-art" role="img" aria-label={itemName(item.slot, item.kind)} style={{ '--c': item.color } as React.CSSProperties}><ItemArt slot={item.slot} kind={item.kind} color={item.color} /></div>
                    <button type="button" className="press s-no" onClick={() => choose(false)} aria-label={ui.leave} title={ui.leave}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" aria-hidden><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></svg>
                    </button>
                  </div>
              )}
             </div>
            </div>
          )}
          {error && <p role="alert" className="s-error">{ui.error}</p>}
        </div>
      </div>
    </div>
  )
}

export function CoinPill({ coins, id, onDoubleClick }: { coins: number; id?: string; onDoubleClick?: () => void }) {
  return <span className="s-coins" id={id} dir="ltr" onDoubleClick={onDoubleClick} aria-label={`${coins} ${SHOP_UI.coins}`}><CoinIcon size={26} /><span key={coins} className="s-num">{coins}</span></span>
}

type BoxCard = { id: string; label: string; color: string; price: number; gift: boolean }

const STEP = .86 // המרחק בין קופסאות, ביחס לרוחב הקופסה הגדולה
const SIDE = 3   // כמה קופסאות מציירים מכל צד של המרכז (רואים אחת מכל צד; השאר שקופות, לתנועה)

/**
 * קרוסלה מעגלית ואינסופית: חצים, גרירה, גלגלת או מקשי חצים. התיבה במרכז גדולה; לחיצה עליה קונה, לחיצה על אחרת מביאה אותה למרכז.
 * pos = מקום וירטואלי (מספר שלם בלי גבול); הקופסה במקום i היא list[i mod אורך]. התנועה היא transform, כך שהבחירה מתחלפת מיד.
 */
function Carousel({ list, start, coins, hint = false, onBuy, onPoor }: { list: BoxCard[]; start: string | null; coins: number; hint?: boolean; onBuy: (id: string) => void; onPoor: () => void }) {
  const ui = SHOP_UI
  const at = (i: number) => list[((i % list.length) + list.length) % list.length]
  const [pos, setPos] = useState(() => Math.max(0, list.findIndex(b => b.id === start)))
  const row = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; pos: number; moved: boolean; trail: { x: number; t: number }[] } | null>(null)
  const wheelAt = useRef(0)
  const blockClick = useRef(false)
  const step = () => ((track.current?.children[0] as HTMLElement | undefined)?.offsetWidth ?? 0) * STEP || 1

  const place = useCallback((p: number, smooth: boolean) => {
    const t = track.current
    if (!t) return
    if (!smooth) t.style.transition = 'none'
    t.style.transform = `translateX(${-p * step()}px)`
    if (!smooth) { void t.offsetWidth; t.style.transition = '' }
  }, [])
  const first = useRef(true)
  const posNow = useRef(pos)
  useLayoutEffect(() => {
    posNow.current = pos
    if (!drag.current?.moved) place(pos, !first.current)
    first.current = false
  }, [pos, place])
  useLayoutEffect(() => {   // שינוי גודל — בלי תנועה
    let w = row.current?.clientWidth
    const ro = new ResizeObserver(() => { if (row.current?.clientWidth !== w) { w = row.current?.clientWidth; place(posNow.current, false) } })
    if (row.current) ro.observe(row.current)
    return () => ro.disconnect()
  }, [place])

  const go = (i: number) => setPos(i)
  // יד על קופסה: רק על קופסה שאפשר לקנות — אם זו שבמרכז יקרה מדי, עוברים לקרובה שאפשר
  useEffect(() => {
    if (!hint) return
    const ok = (i: number) => { const b = at(i); return b.gift || b.price <= coins }
    if (ok(pos)) return
    for (let d = 1; d < list.length; d++) {
      if (ok(pos + d)) return setPos(pos + d)
      if (ok(pos - d)) return setPos(pos - d)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- רק כשהיד מופיעה
  }, [hint])

  function down(e: React.PointerEvent) {
    blockClick.current = false
    if (e.button === 0) drag.current = { x: e.clientX, pos, moved: false, trail: [] }
  }
  function move(e: React.PointerEvent) {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    if (!d.moved && Math.abs(dx) > 8) { d.moved = true; row.current?.setPointerCapture(e.pointerId) }
    if (!d.moved) return
    const now = performance.now(), raw = d.pos - dx / step()
    d.trail = [...d.trail.filter(p => now - p.t < 90), { x: e.clientX, t: now }]
    place(raw, false)
    setPos(Math.round(raw))
  }
  function up(e: React.PointerEvent) {
    const d = drag.current
    drag.current = null
    if (!d?.moved) return
    blockClick.current = true   // סוף גרירה אינו לחיצה על קופסה
    setTimeout(() => { blockClick.current = false }, 50)
    const a = d.trail[0], v = a && performance.now() > a.t ? (e.clientX - a.x) / (performance.now() - a.t) : 0   // px לאלפית שנייה
    const raw = d.pos - (e.clientX - d.x) / step()
    const to = Math.round(raw - Math.max(-2, Math.min(2, v * 180 / step())))
    place(to, true)
    setPos(to)
  }
  function wheel(e: React.WheelEvent) {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    const now = performance.now()
    if (Math.abs(d) < 8 || now - wheelAt.current < 160) return
    wheelAt.current = now
    go(pos + Math.sign(d))
  }

  const arrow = (d: string, label: string, by: number) => (
    <button type="button" className="press c-light s-arrow" aria-label={label} title={label} onClick={() => setPos(p => p + by)}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
    </button>
  )

  return (
    <div className="s-carousel" dir="ltr" onKeyDown={e => { if (e.key === 'ArrowLeft') go(pos - 1); else if (e.key === 'ArrowRight') go(pos + 1) }}>
      {arrow('M15 5l-7 7 7 7', ui.prevBox, -1)}
      <div ref={row} className="s-row" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={wheel}>
        <div ref={track} className="s-track">
          {Array.from({ length: SIDE * 2 + 1 }, (_, k) => pos - SIDE + k).map(i => {
            const b = at(i), sel = i === pos, missing = b.gift ? 0 : b.price - coins
            return (
              <button key={i} type="button" className="s-box" data-sel={sel || undefined} data-near={Math.abs(i - pos) === 1 || undefined} data-poor={missing > 0 || undefined} tabIndex={sel ? 0 : -1}
                style={{ left: `calc(var(--bw) * ${STEP * i})` }}
                aria-label={`${b.label}, ${b.gift ? ui.gift : `${b.price} ${ui.coins}`}`}
                onClick={() => {
                  if (blockClick.current) return
                  if (!sel) go(i)
                  else if (missing > 0) onPoor()
                  else onBuy(b.id)
                }}>
                <GiftChestStill color={b.color} gift={b.gift} />
                {hint && sel && <TapHand />}
                <span className="s-price" dir="ltr">
                  {b.gift ? <span dir="rtl">{ui.gift}</span> : <><CoinIcon size={34} />{b.price}</>}
                </span>
              </button>
            )
          })}
        </div>
      </div>
      {arrow('M9 5l7 7-7 7', ui.nextBox, 1)}
    </div>
  )
}
