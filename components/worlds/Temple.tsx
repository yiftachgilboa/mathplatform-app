'use client'
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import makeTemple from '@/public/practices/kidodo-temple.js'
import { TILT } from '@/components/course/mapBuildings'
import { speak } from '@/lib/course/speak'
import type { Look } from '@/lib/shop/config'
import { WORLD_UI } from '@/lib/worlds/content'
import { frameOf } from './areaArt'

/* eslint-disable @typescript-eslint/no-explicit-any -- ספריית הארט היא JS רגיל (art/lowpoly.js) */

/** המידות של החדר. door = הפתח שנכנסים ויוצאים בו, kid ו-wizard = איפה הם עומדים. האוויר שביניהם, מעל הרצפה, פנוי לספר הקסמים (ה14) */
function roomOf(W: number, H: number) {
  const narrow = W < 560, short = H < 480, gy = H - Math.max(20, H * .07), fy = gy - Math.max(14, H * .045), ch = Math.max(46, Math.min(104, H * .125))
  const tall = Math.max(84, Math.min(210, H * .3, W * .29)), cw = Math.max(narrow ? 30 : 40, Math.min(W * .1, H * .14)), cl = cw * .2, colR = cl + cw * .66
  const ft = narrow || short ? 13 : 20, lt = narrow || short ? 18 : 30, ts = Math.max(20, Math.min(46, H * .055)), dw = tall * 1.02 + ft * 2, rows = Math.max(1, Math.round((tall * 1.5 + lt) / ch))
  const dc = Math.max(colR + dw / 2 + ts * .5 + 8, W * .26), x0 = dc - dw / 2, x1 = dc + dw / 2, y0 = fy - rows * ch, ov = Math.min(ts, x0 - colR)
  const wizard = { x: Math.min(W - tall * .5 - 8, W * .76), y: gy, h: tall * 1.16 }, kid = { x: Math.max(dc + dw * .5 + tall * .12, W * .46), y: gy, h: tall }
  const statue = W > 1100 ? { x: W * .93, h: Math.min(H * .17, ch * 1.45) } : null
  return { W, H, narrow, short, gy, fy, cw, cl, ft, lt, ts, statue, kid, wizard, tx: wizard.x, podW: tall * .9, towerY: gy - tall * 1.4,
    door: { x0, x1, y0, y1: fy }, slab: { x0: x0 + ft, x1: x1 - ft, y0: y0 + lt, y1: fy }, shelf: { x0: x0 - ov, x1: x1 + ts, y0, y1: y0 + lt } }
}

/** הבועה מעל הקוסם, בתוך המסך, והחוד שלה מצביע עליו. בחדר נמוך היא בגובה של כפתור היציאה, ולכן לא מגיעה אליו */
function bubbleAt(W: number, x: number, short: boolean) {
  const width = W < 560 ? 204 : 340, left = Math.max(12, Math.min(W - (short ? 72 : 12) - width, x - width / 2))
  return { left, width, '--tail': `${x - left}px` }
}

const WALK = 1000
export type TempleHandle = { close: () => void }

/**
 * בתוך המקדש (ה13): אותו מקדש של החזרה הקצרה (kidodo-temple.js), בלי הדלת עם התרגילים. הקוסם מקבל את הילד במשפט אחד.
 * עומד במקום הטיול, כמו חנות של בית. יוצאים דרך הפתח, באיקס או ב-Escape. onLeave נקרא פעם אחת, והביקור מנוצל רק אז.
 */
export default function Temple({ LP, look, ref, onLeave }: { LP: any; look: Look; ref?: React.Ref<TempleHandle>; onLeave: () => void }) {
  const box = useRef<HTMLDivElement>(null), kidEl = useRef<HTMLDivElement>(null), left = useRef(false)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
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
    const { wall, torches } = temple.temple(room), { back, frame } = temple.doorway(room)
    // אובייקט אחד לכל החדר: אובייקט חדש בכל רינדור מצייר את הקיר מחדש, והלפידים נעלמים
    const html = { __html: `<defs><linearGradient id="dayG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0B8" stop-opacity=".62"/><stop offset="1" stop-color="#FFD95A" stop-opacity="0"/></linearGradient></defs>${wall}${back}${frame}<polygon points="${temple.daylight(room, 1)}" fill="url(#dayG)"/>${torches}` }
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
  const [said, setSaid] = useState(false)
  const act = useRef({ walk: 1, talk: 0 }), intro = useRef(0), going = useRef(false)
  const stroll = useCallback((out: boolean, done: () => void) => {
    const el = kidEl.current!, r = roomOf(box.current!.clientWidth, box.current!.clientHeight), dx = (r.slab.x0 + r.slab.x1) / 2 - r.kid.x, at = { transform: `translate(${dx}px,${r.fy - r.gy}px) scale(.86)`, opacity: .2 }, near = { transform: 'none', opacity: 1 }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { act.current.walk = 0; done(); return 0 }
    act.current.walk = out ? -1 : 1
    el.animate(out ? [near, at] : [at, near], { duration: WALK, easing: 'ease-in-out', fill: out ? 'forwards' : 'none' })
    return window.setTimeout(() => { act.current.walk = 0; done() }, WALK)
  }, [])
  const ready = !!room
  useEffect(() => {
    if (!ready) return
    let hush: (() => void) | null = null
    const t = intro.current = stroll(false, () => {
      setSaid(true); act.current.talk = performance.now() + 3200
      if (localStorage.getItem('kidodo-guide-muted') !== '1') hush = speak(WORLD_UI.wizard, () => {})
    })
    return () => { clearTimeout(t); hush?.() }
  }, [ready, stroll])
  const wizard = useCallback((p: any) => LP.character('wizard', p), [LP]), kid = useCallback((p: any) => LP.hero(look, { size: 100, ...p }), [LP, look])
  const goOut = () => { if (going.current) return; going.current = true; clearTimeout(intro.current); stroll(true, leave) }

  return (
    <div ref={box} className="t-room" role="dialog" aria-label={WORLD_UI.temple} tabIndex={-1} dir="rtl">
      {room && (
        <>
          <svg className="t-wall" viewBox={`0 0 ${room.W} ${room.H}`} aria-hidden dangerouslySetInnerHTML={drawn!.html} />
          <button type="button" className="t-out" aria-label={WORLD_UI.leaveTemple} title={WORLD_UI.leaveTemple} onClick={goOut}
            style={{ left: room.slab.x0, top: room.slab.y0, width: room.slab.x1 - room.slab.x0, height: room.slab.y1 - room.slab.y0 }} />
          <Figure LP={LP} at={room.wizard} make={wizard} input={now => ({ look: [-.7, .1], idle: true, rot: -.3, talking: now < act.current.talk })} />
          <div ref={kidEl} className="t-kid" style={{ left: room.kid.x, top: room.kid.y }}>
            <Figure LP={LP} at={{ x: 0, y: 0, h: room.kid.h }} make={kid}
              input={() => { const { walk } = act.current; return walk ? { pose: 'walk', rot: walk > 0 ? .9 : -2.4 } : { look: [.8, -.3], idle: true, rot: .35 } }} />
          </div>
          {said && <p className="t-say" style={{ ...bubbleAt(room.W, room.wizard.x, room.short), bottom: room.H - room.gy + room.wizard.h * 1.12 } as React.CSSProperties}>{WORLD_UI.wizard}</p>}
        </>
      )}
      <button type="button" className="press s-close t-close" aria-label={WORLD_UI.leaveTemple} title={WORLD_UI.leaveTemple} onClick={leave}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <p className="sr-only" aria-live="polite">{said && WORLD_UI.wizard}</p>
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
