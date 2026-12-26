'use client'
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fill } from '@/lib/course/content'
import makeTemple from '@/public/practices/kidodo-temple.js'
import { TILT } from '@/components/course/mapBuildings'
import { speak } from '@/lib/course/speak'
import type { Look } from '@/lib/shop/config'
import { WORLD_UI } from '@/lib/worlds/content'
import { lessonFor, type Lesson, type Spells } from '@/lib/worlds/spells'
import { frameOf } from './areaArt'
import { sounds } from './prizeArt'
import SpellBooks, { OldBook, nameOf } from './SpellBook'
import { doorSvg } from './templeArt'
import { spellKit, spellOf } from './spellArt'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

/** המידות של החדר. door = הפתח שנכנסים ויוצאים בו, kid ו-wizard = איפה הם עומדים: רחוק זה מזה, כדי שרואים את כל הקסם עף עד המגן של הקוסם (ה21) */
function roomOf(W: number, H: number) {
  const narrow = W < 560, short = H < 480, gy = H - Math.max(20, H * .07), fy = gy - Math.max(14, H * .045), ch = Math.max(46, Math.min(104, H * .125))
  const tall = Math.max(84, Math.min(210, H * .3, W * .26)), cw = Math.max(narrow ? 30 : 40, Math.min(W * .1, H * .14)), cl = cw * .2, colR = cl + cw * .66
  const ft = narrow || short ? 13 : 20, lt = narrow || short ? 18 : 30, ts = Math.max(20, Math.min(46, H * .055)), dw = tall * 1.02 + ft * 2, rows = Math.max(1, Math.round((tall * 1.5 + lt) / ch))
  const dc = Math.max(colR + dw / 2 + ts * .5 + 8, W * .26), x0 = dc - dw / 2, x1 = dc + dw / 2, y0 = fy - rows * ch, ov = Math.min(ts, x0 - colR)
  const wizard = { x: Math.min(W - tall * .86, W * .78), y: gy, h: tall * 1.16 }, kid = { x: Math.max(tall * .5, wizard.x - tall * 2.7), y: gy, h: tall }
  const statue = W > 1100 ? { x: W * .93, h: Math.min(H * .17, ch * 1.45) } : null
  return { W, H, narrow, short, gy, fy, cw, cl, ft, lt, ts, statue, kid, wizard, tx: wizard.x, podW: tall * .9, towerY: gy - tall * 1.4,
    door: { x0, x1, y0, y1: fy }, slab: { x0: x0 + ft, x1: x1 - ft, y0: y0 + lt, y1: fy }, shelf: { x0: x0 - ov, x1: x1 + ts, y0, y1: y0 + lt } }
}

/** הבועה מעל הקוסם, בתוך המסך, והחוד שלה מצביע עליו. בחדר נמוך היא בגובה של כפתור היציאה, ולכן לא מגיעה אליו */
function bubbleAt(W: number, x: number, short: boolean) {
  const width = W < 560 ? 204 : 340, left = Math.max(12, Math.min(W - (short ? 72 : 12) - width, x - width / 2))
  return { left, width, '--tail': `${x - left}px` }
}

const WALK = 1000, DOOR = 350
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]
/** התנוחה של דמות עכשיו. null = עומדת ומסתכלת */
type Act = { pose?: string; expression?: string } | null
export type TempleHandle = { close: () => void }

/**
 * בתוך המקדש (ה13): אותו מקדש של החזרה הקצרה (kidodo-temple.js), ועל הדלת כוכב במקום התרגילים. היא נסגרת אחרי שהילד נכנס, ונפתחת כשהוא יוצא (ה21).
 * הקוסם אומר משפט, ואז מופיעים שלושה ספרים סגורים (ה22): הילד בוחר קסם ומטיל אותו על המגן של הקוסם. בסוף נפתח הספר הישן עם כל הקסמים שלו, ומשם יוצאים.
 * עומד במקום הטיול, כמו חנות של בית. יוצאים דרך הפתח, באיקס או ב-Escape. onLeave נקרא פעם אחת.
 * onLearned נקרא ברגע הבחירה, ורק הוא מנצל את הביקור: מי שיצא בלי לבחור יכול לחזור.
 */
export default function Temple({ LP, look, spells, ref, onLearned, onLeave }: { LP: any; look: Look; spells: Spells; ref?: React.Ref<TempleHandle>; onLearned: (kind: Lesson, id: string) => void; onLeave: () => void }) {
  const box = useRef<HTMLDivElement>(null), kidEl = useRef<HTMLDivElement>(null), left = useRef(false)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const opened = useRef(false), [door, setDoor] = useState(true)
  const [seed] = useState(() => Math.floor(Math.random() * 1e9))
  useLayoutEffect(() => {
    const el = box.current!, ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el); el.focus({ preventScroll: true })
    return () => ro.disconnect()
  }, [])
  const room = useMemo(() => (size?.w && size.h ? roomOf(size.w, size.h) : null), [size])
  // מקדש חדש לכל גודל: הלפידים של הקודם עוד זזים עד שהציור מתחלף
  const drawn = useMemo(() => {
    if (!room) return null
    const temple = makeTemple(LP, seed)
    const { wall, torches } = temple.temple(room), { back, frame } = temple.doorway(room), { x0, x1, y0, y1 } = room.slab
    // אובייקט אחד לכל החדר: אובייקט חדש בכל רינדור מצייר את הקיר מחדש, והלפידים נעלמים
    const html = { __html: `<defs><linearGradient id="dayG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0B8" stop-opacity=".62"/><stop offset="1" stop-color="#FFD95A" stop-opacity="0"/></linearGradient></defs><clipPath id="doorC"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/></clipPath>${wall}${back}<g clip-path="url(#doorC)"><g transform="translate(${x0} ${y0})"><g class="t-slab">${doorSvg(x1 - x0, y1 - y0, LP.hex2rgb(temple.mix(temple.SLAB, temple.INK, .3)))}</g></g></g>${frame}<polygon class="t-day" points="${temple.daylight(room, 1)}" fill="url(#dayG)"/>${torches}` }
    return { temple, html }
  }, [LP, seed, room])
  useEffect(() => {
    if (!drawn) return
    const { temple } = drawn
    temple.light()
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    const loop = (now: number) => { temple.torches(now); if (!still) raf = requestAnimationFrame(loop) }
    loop(performance.now())
    return () => cancelAnimationFrame(raf)
  }, [drawn])

  const leave = useCallback(() => { if (!left.current) { left.current = true; onLeave() } }, [onLeave])
  useImperativeHandle(ref, () => ({ close: leave }), [leave])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') leave() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [leave])

  // ---- הילד נכנס מהפתח, הקוסם מדבר, ובלחיצה על הפתח הילד חוזר אליו ויוצא ----
  const [said, setSaid] = useState(''), [open, setOpen] = useState(false), [got, setGot] = useState(''), [old, setOld] = useState('')
  // השיעור נקבע בכניסה: אחרי הבחירה spells כבר כולל את הקסם החדש
  const [lesson] = useState(() => lessonFor(spells)), [novice] = useState(() => spells.known.length === 1)
  const act = useRef<{ walk: number; talk: number; kid: Act; wizard: Act }>({ walk: 1, talk: 0, kid: null, wizard: null }), intro = useRef(0), going = useRef(false)
  const hush = useRef<(() => void) | null>(null), clocks = useRef(new Set<number>()), alive = useRef(true)
  const say = useCallback((text: string, then?: () => void) => {
    setSaid(text); act.current.talk = performance.now() + 3200
    hush.current?.()
    hush.current = localStorage.getItem('kidodo-guide-muted') === '1' ? null : speak(text, () => then?.())
    // בלי קול, או קול שלא מודיע על הסוף: ממשיכים לבד
    if (then) { const t = window.setTimeout(then, hush.current ? 6500 : 2800); clocks.current.add(t) }
  }, [])
  useEffect(() => { const c = clocks.current; alive.current = true; return () => { alive.current = false; c.forEach(clearTimeout); hush.current?.() } }, [])
  const stroll = useCallback((out: boolean, done: () => void) => {
    const el = kidEl.current!, r = roomOf(box.current!.clientWidth, box.current!.clientHeight), dx = (r.slab.x0 + r.slab.x1) / 2 - el.offsetLeft, at = { transform: `translate(${dx}px,${r.fy - r.gy}px) scale(.86)`, opacity: .2 }, near = { transform: 'none', opacity: 1 }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { act.current.walk = 0; setDoor(false); done(); return 0 }
    act.current.walk = out ? -1 : 1; setDoor(true); sounds.door()
    el.animate(out ? [near, at] : [at, near], { duration: WALK, delay: out ? DOOR : 0, easing: 'ease-in-out', fill: out ? 'forwards' : 'none' })
    return window.setTimeout(() => { act.current.walk = 0; if (!out) setDoor(false); done() }, WALK + (out ? DOOR : 0))
  }, [])
  const openBook = useCallback(() => {
    if (going.current || opened.current) return
    opened.current = true
    setSaid(''); setOpen(true); act.current.talk = performance.now() + 1800
    hush.current?.()
    hush.current = localStorage.getItem('kidodo-guide-muted') === '1' ? null : speak(WORLD_UI.pickSpell[lesson.kind], () => {})
  }, [lesson])
  const ready = !!room
  useEffect(() => {
    if (!ready || opened.current) return
    const t = intro.current = stroll(false, () => say(pick(WORLD_UI.wizard), openBook))
    return () => clearTimeout(t)
  }, [ready, stroll, say, openBook])
  const wizard = useCallback((p: any) => LP.character('wizard', p), [LP]), kid = useCallback((p: any) => LP.hero(look, { size: 100, ...p }), [LP, look])
  const goOut = () => { if (going.current) return; going.current = true; clearTimeout(intro.current); setSaid(''); setOpen(false); setOld(''); stroll(true, leave) }

  // ---- הקסם: אותו מנוע ואותו ציור כמו בקרב (kidodo-spells.js), והקוסם עוצר אותו במגן ----
  const front = useRef<HTMLCanvasElement>(null), back = useRef<HTMLCanvasElement>(null), kit = spellKit(LP)
  useEffect(() => (ready ? kit.FX.mount(front.current, back.current, () => [box.current!.clientWidth, box.current!.clientHeight]) : undefined), [kit, ready])
  const cast = async (id: string, gold: boolean) => {
    const wait = (ms: number) => new Promise(r => { clocks.current.add(window.setTimeout(r, ms)) }), a = act.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const o = spellOf(LP, look, id, gold), E = kit.ENG[o.eng]
    await Promise.race([kit.warm([o]), wait(900)])
    const r = roomOf(box.current!.clientWidth, box.current!.clientHeight), s = r.kid.h * 1.1, body = (x: number, dir: number) => ({ s, dir, x, floor: r.gy, hand: [x + dir * s * .5, r.gy - s * .4], over: [x, r.gy - s * 1.05], mid: [x, r.gy - s * .45], top: [x, r.gy - s], foot: [x + dir * s * .3, r.gy] })
    const from = body(r.kid.x, 1), to = body(r.wizard.x, -1), eyes = () => [.13, .27].map(k => [from.x + s * k, r.gy - s * .66])
    a.kid = { pose: o.pre || E.pre, expression: 'happy' }; a.wizard = { pose: 'stand', expression: 'surprised' }
    kit.gather(o, from, eyes, () => null)
    await wait(550)
    a.kid = { pose: o.cast || kit.val(E.cast, o), expression: 'joy' }
    const hit = kit.hitOf(o, 'dome'), early = Math.max(0, kit.firstOf(o, 'dome') - 450)
    const flown = kit.cast(o, { hand: from.hand, over: from.over, eyes, foot: from.foot, edge: kit.SHIELD_R.dome * s, shield: 'dome', mid: to.mid, top: to.top, feet: [to.x, r.gy], floor: r.gy, s, dir: 1, move() {}, shake() {} })
    await wait(early)
    a.wizard = { pose: 'push', expression: 'happy' }
    kit.shield('dome', to, hit - early + 850)
    await wait(hit - early + 350)
    a.kid = { pose: 'cheer', expression: 'joy' }; a.wizard = { expression: 'joy' }
    await Promise.all([flown, wait(900)])
    a.kid = a.wizard = null
  }
  const choose = (id: string) => {
    if (got || going.current) return
    const { kind } = lesson, gold = kind !== 'new'
    setOpen(false); setGot(id); onLearned(kind, id)
    hush.current?.(); box.current!.focus({ preventScroll: true })
    cast(id, gold).then(() => { if (!alive.current || going.current) return; const text = fill(pick(WORLD_UI.learned[kind]), { name: nameOf(id, false) }); say(text); setSaid(''); setOld(text) })
  }

  /** הגובה הפנוי לספרים: מעל הקוסם, ובחדר נמוך כל החדר */
  const air = room ? (room.short ? room.H : room.gy - room.wizard.h * 1.04) : 0
  return (
    <div ref={box} className="t-room" role="dialog" aria-label={WORLD_UI.temple} tabIndex={-1} dir="rtl" data-door={door || undefined} onClick={() => { if (said && !got) openBook() }}>
      {room && (
        <>
          <svg className="t-wall" viewBox={`0 0 ${room.W} ${room.H}`} aria-hidden dangerouslySetInnerHTML={drawn!.html} />
          <button type="button" className="t-out" aria-label={WORLD_UI.leaveTemple} title={WORLD_UI.leaveTemple} onClick={e => { e.stopPropagation(); goOut() }}
            style={{ left: room.slab.x0, top: room.slab.y0, width: room.slab.x1 - room.slab.x0, height: room.slab.y1 - room.slab.y0 }} />
          <canvas ref={back} className="t-fx" />
          <Figure LP={LP} at={room.wizard} make={wizard} input={now => { const { wizard } = act.current; return { look: [-.7, .1], idle: !wizard, rot: wizard ? -.6 : -.3, talking: now < act.current.talk, snap: !!wizard, ...wizard } }} />
          <div ref={kidEl} className="t-kid" style={{ left: room.kid.x, top: room.kid.y }}>
            <Figure LP={LP} at={{ x: 0, y: 0, h: room.kid.h }} make={kid}
              input={() => { const { walk, kid } = act.current; return walk ? { pose: 'walk', rot: walk > 0 ? .9 : -2.4 } : kid ? { ...kid, look: [.7, 0], rot: .6, snap: true } : { look: [.8, -.3], idle: true, rot: .35 } }} />
          </div>
          <canvas ref={front} className="t-fx" />
          {(open || old) && <div className="t-dim" data-over={room.short || undefined} />}
          {(open || old) && (
            <div className="t-air" data-top={(!room.short && room.narrow) || undefined} style={{ height: air }}>
              {open ? <SpellBooks LP={LP} look={look} kind={lesson.kind} ids={lesson.ids} w={room.W - (room.short ? 136 : 24)} h={air - (!room.short && room.narrow ? 74 : 16)} hint={novice} onPick={choose} />
                : <OldBook LP={LP} look={look} spells={spells} fresh={got} title={old} w={room.W - (room.short ? 136 : 24)} h={air - (!room.short && room.narrow ? 74 : 16)} onDone={goOut} />}
            </div>
          )}
          {said && <p className="t-say" style={{ ...bubbleAt(room.W, room.wizard.x, room.short), bottom: room.H - room.gy + room.wizard.h * 1.12 } as React.CSSProperties}>{said}</p>}
        </>
      )}
      <button type="button" className="press s-close t-close" aria-label={WORLD_UI.leaveTemple} title={WORLD_UI.leaveTemple} onClick={e => { e.stopPropagation(); leave() }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <p className="sr-only" aria-live="polite">{said}</p>
    </div>
  )
}

/** דמות חיה בגובה at.h פיקסלים, שהרגליים שלה ב-(x, y) */
function Figure({ LP, at: { x, y, h }, make, input }: { LP: any; at: { x: number; y: number; h: number }; make: (p: any) => any; input: (now: number) => any }) {
  const el = useRef<HTMLDivElement>(null), fns = useRef({ make, input })
  useLayoutEffect(() => { fns.current = { make, input } })
  const f = useMemo(() => { const one = frameOf(LP, make({ pose: 'stand', t: 0, rot: 0 }), 1); return frameOf(LP, make({ pose: 'stand', t: 0, rot: 0 }), h / one.h) }, [LP, h, make])
  useLayoutEffect(() => LP.perform(el.current, { vb: f.vb, a: TILT, fps: 22, make: (p: any) => fns.current.make(p), input: () => fns.current.input(performance.now()), mind: LP.mind({}) }) as () => void, [LP, f])
  return <div ref={el} className="t-fig" data-lp="" style={{ left: x + f.left, top: y + f.top, width: f.w, height: f.h }} aria-hidden />
}
