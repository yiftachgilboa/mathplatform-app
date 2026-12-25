'use client'
import { createPortal } from 'react-dom'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { warmSpeech } from '@/lib/course/practice'
import { PlayIcon } from './art'

/** גובה ה"מסך" שההתנסות רואה כשהיא מוקטנת בתוך השלב (היא מעוצבת למסך מלא). */
const VIRTUAL_H = 640
/** הקרב של העולמות בטלפון נמוך: מתחת לגובה הזה הוא מוקטן, כדי ששלוש הרמות והאויב ייכנסו */
const TIGHT_H = 540

/** שליטה במשחק שב-iframe (אותו מקור): KidodoPause מגיע מ-public/practices/kidodo-practice.js */
type GameWindow = Window & { KidodoPause?: { pause: () => void; play: () => void; silence: () => void }; KidodoPractice?: { corner?: boolean } }

/**
 * שלב 2 — התנסות (public/practices) בתוך השלב, כמו סרטון:
 * נטענת מיד כשנכנסים לשלב ומוצגת בקטן, קפואה ושקטה, מאחורי כפתור Play. כפתור מגדיל למסך מלא.
 * רק Play מתחיל קול, זמן ותנועה. החנות / החגיגה (paused) והסתרת הדף עוצרות את המשחק, וחוזרים שוב ב-Play.
 * משחק SDK ישן (/games) לא יודע להיטען קפוא: הוא נטען רק ב-Play, ומקבל את אותו קובץ עצירה.
 * ההתנסות מדברת עם העמוד דרך postMessage (kidodo-practice.js): complete / next / exit.
 */
/** מה שהמשחק מספר בסיום: התנסות — האם התרגיל האחרון נפתר בלי טעות; מבחן — כמה נכונות וכמה טעויות; קרב המילים — הרמה שנבחרה, וכל שאלה ובאיזה ניסיון נענתה */
export type PracticeResult = { lastOk?: boolean; correct?: number; wrong?: number; level?: 1 | 2 | 3; asked?: { id: string; tries: number }[] }

export default function PracticeStage({ src, enlargeLabel, shrinkLabel, startLabel, tint, bg = '#fff', full, paused = false, autoPlay = false, hold = false, onRunning, onStarted, onComplete, onNext, onExit, onAnswer, onWeak, onCheck }: {
  /** מתחיל מיד, בלי מסך Play (הלחיצה שפתחה את השלב היא ההתחלה — עמוד הילד) */
  autoPlay?: boolean
  /** ממלא את המקום שהוא עומד בו, בכל רוחב (הקרב של העולמות). המקום עצמו גדל למסך מלא וקטן: on = עכשיו מלא. המשחק מציג ✕ משלו, והוא קורא ל-onExit */
  full?: { on: boolean; label: string; toggle: () => void }
  onExit?: () => void
  /** נטען מראש: מוסתר ועצור, ומתחיל ברגע שזה יורד */
  hold?: boolean
  /** מה רואים עד שהמשחק מצויר */
  bg?: string
  src: string; enlargeLabel: string; shrinkLabel?: string; startLabel: string; tint?: string; paused?: boolean; /** מי ששומר בעצמו (עולמות) מחזיר כמה מטבעות נוספו, והמשחק מציג אותם */ onComplete: (passed?: boolean, r?: PracticeResult) => void | Promise<number>; onNext: () => void
  /** החזרה הקצרה: מפתחות התרגילים של האבנים שצריכות חיזוק */
  onWeak?: (keys: string[]) => void
  /** בדיקת הידע נגמרה: השיעור שהרמה מתאימה לו, מה ידע, ואם נעצרה באמצע */
  onCheck?: (r: { level: number; known: string[]; stopped: boolean }) => void
  /** הקרב של העולמות: הילד בחר רמה */
  onStarted?: () => void
  /** המשחק רץ / נעצר. נקרא לפני שהמשחק מתחיל לדבר */
  onRunning?: (running: boolean) => void
  /** כל תשובה במשחק (לבר של השלב). id = השאלה, רק בקרב המילים */
  onAnswer?: (correct: boolean, id?: string) => void
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  // טלפון: ההתנסות כולה בשכבה על כל המסך (פורטל ל-body, כדי שאף אב בלוח לא יחתוך או יגביל אותה). נקבע פעם אחת, כדי שה-iframe לא ייטען מחדש
  const [portal] = useState(() => !full && autoPlay && typeof window !== 'undefined' && window.matchMedia('(max-width:699px)').matches)
  const fixed = portal || Boolean(full)   // הגודל לא משתנה מכאן
  const [big, setBig] = useState(fixed)
  const [cornerFree, setCornerFree] = useState(true)   // false = the game's end screen puts its own button in that slot
  const [corner, setCorner] = useState(false)   // the game asked for our button in its top-left slot
  const [running, setRunning] = useState(autoPlay && !hold)  // the child tapped Play
  const [started, setStarted] = useState(autoPlay)  // ...at least once
  const ownsPause = src.startsWith('/practices/')
  const runningRef = useRef(autoPlay && !hold)

  // ---- עצירה והמשך ----
  const game = () => frameRef.current?.contentWindow as GameWindow | null | undefined
  const sync = useCallback(() => {
    try {
      const g = (frameRef.current?.contentWindow as GameWindow | null | undefined)?.KidodoPause
      if (runningRef.current) g?.play(); else g?.pause()
    } catch { /* not our page */ }
  }, [])

  const onRunningRef = useRef(onRunning)
  useEffect(() => { onRunningRef.current = onRunning })
  // autoPlay: המשחק מתחיל כשה-iframe נטען (onLoad ← sync)
  useEffect(() => { if (autoPlay && !hold) onRunningRef.current?.(true) }, [autoPlay, hold])
  const wasHeld = useRef(hold)
  useEffect(() => {
    if (hold || !wasHeld.current) return
    wasHeld.current = false
    runningRef.current = true
    setRunning(true)   // eslint-disable-line react-hooks/set-state-in-effect
    sync()
    setTimeout(() => frameRef.current?.focus(), 50)
  }, [hold, sync])

  function play() {
    onRunningRef.current?.(true)
    warmSpeech()
    runningRef.current = true
    setRunning(true); setStarted(true)
    sync()               // בתוך הלחיצה עצמה: כך הדפדפן מרשה קול
    setTimeout(() => frameRef.current?.focus(), 50)
  }

  const stop = useCallback(() => {
    if (runningRef.current) onRunningRef.current?.(false)
    runningRef.current = false
    setRunning(false)
    sync()
  }, [sync])

  useEffect(() => {
    if (!portal || hold) return
    document.body.dataset.kdFull = '1'
    return () => { delete document.body.dataset.kdFull }
  }, [portal, hold])

  // מסך אחר עלה על הקורס (במסך מלא הוא לא מכסה את המשחק)
  const covered = paused && (!big || full)
  useEffect(() => { if (covered) stop() }, [covered, stop])   // eslint-disable-line react-hooks/set-state-in-effect

  useEffect(() => {
    const onHide = () => { if (document.hidden) stop() }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [stop])

  // יציאה מהשלב: הקראה שהתחילה לא ממשיכה אחרי שה-iframe נמחק
  useLayoutEffect(() => {
    const el = frameRef
    return () => {
      try { (el.current?.contentWindow as GameWindow | null | undefined)?.KidodoPause?.silence() } catch { /* not our page */ }
      try { window.speechSynthesis?.cancel() } catch { /* no speech */ }
    }
  }, [])

  // דף שנפתח ישר על המשחק: ההודעה corner נשלחה לפני שהקורס הקשיב
  useEffect(() => {
    try { if ((frameRef.current?.contentWindow as GameWindow | null | undefined)?.KidodoPractice?.corner) setCorner(true) } catch { /* not our page */ }   // eslint-disable-line react-hooks/set-state-in-effect
  }, [])

  function onLoad() {
    const doc = frameRef.current?.contentDocument
    if (full) frameRef.current?.focus()
    if (ownsPause || !doc || game()?.KidodoPause) { sync(); return }
    const s = doc.createElement('script')
    s.src = '/practices/kidodo-practice.js'
    s.dataset.run = ''
    s.onload = sync
    doc.head.appendChild(s)
  }

  // גודל התיבה → קנה המידה של ההתנסות המוקטנת
  useLayoutEffect(() => {
    const el = boxRef.current
    if (!el) return
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const shrink = useCallback(() => {
    if (fixed) return
    setBig(false)
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  }, [fixed])

  function enlarge() {
    warmSpeech()
    setBig(true)
    // מסך מלא אמיתי איפה שאפשר (מחשב, אנדרואיד). באייפון — שכבה על כל המסך.
    const el = boxRef.current
    if (el?.requestFullscreen) el.requestFullscreen().catch(() => {})
    setTimeout(() => frameRef.current?.focus(), 50)
  }

  // יציאה ממסך מלא (Esc / כפתור חזרה) → חוזרים לקטן
  useEffect(() => {
    if (fixed) return
    const onFs = () => { if (!document.fullscreenElement) setBig(false) }
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [fixed])

  // הודעות מההתנסות
  const onCompleteRef = useRef(onComplete)
  const onNextRef = useRef(onNext)
  const onExitRef = useRef(onExit)
  const onAnswerRef = useRef(onAnswer)
  const onWeakRef = useRef(onWeak)
  const onCheckRef = useRef(onCheck)
  const onStartedRef = useRef(onStarted)
  useEffect(() => { onCompleteRef.current = onComplete; onNextRef.current = onNext; onExitRef.current = onExit; onAnswerRef.current = onAnswer; onWeakRef.current = onWeak; onCheckRef.current = onCheck; onStartedRef.current = onStarted })
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return
      const a = (e.data as { kidodo?: string } | null)?.kidodo
      if (a === 'answer') { const d = e.data as { correct?: boolean; id?: string }; onAnswerRef.current?.(!!d.correct, d.id) }
      else if (a === 'started') onStartedRef.current?.()
      else if (a === 'complete') {
        const game = e.source as Window
        onCompleteRef.current((e.data as { passed?: boolean }).passed, e.data as PracticeResult)?.then(coins => game.postMessage({ kidodo: 'earned', coins }, window.location.origin))
      }
      else if (a === 'weak') onWeakRef.current?.(((e.data as { k?: unknown }).k as string[] | undefined)?.filter(x => typeof x === 'string') ?? [])
      else if (a === 'check') {
        const d = e.data as { level?: unknown; known?: unknown; stopped?: unknown }
        onCheckRef.current?.({ level: Number(d.level) || 1, known: Array.isArray(d.known) ? d.known.filter((x): x is string => typeof x === 'string') : [], stopped: d.stopped === true })
      }
      else if (a === 'next') { shrink(); onNextRef.current() }
      else if (a === 'exit') { shrink(); onExitRef.current?.() }
      else if (a === 'corner') setCorner(true)
      else if (a === 'cornerBusy') setCornerFree(!(e.data as { on?: unknown }).on)
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [shrink])

  const tight = full && size && size.w < 700 && size.h < TIGHT_H
  const scale = size ? Math.min(1, size.h / (tight ? TIGHT_H : VIRTUAL_H)) : 1
  const k = tight ? scale : big ? 1 : Math.max(.7, scale)   // the corner button follows the game's own button size
  const frameStyle: React.CSSProperties = (big && !tight) || !size
    ? { position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }
    : {
        position: 'absolute', top: 0, left: 0, border: 0,
        width: size.w / scale, height: size.h / scale,
        transform: `scale(${scale})`, transformOrigin: '0 0',
      }

  const node = (
    <div ref={boxRef} className="box panel-in c-practice" data-big={big || undefined} data-portal={portal || undefined}
      style={full ? { position: 'absolute', inset: 0, zIndex: 6, minHeight: 0, maxHeight: 'none', aspectRatio: 'auto', background: bg, overflow: 'hidden' } : big ? { position: 'fixed', inset: 0, zIndex: 60, minHeight: 0, maxHeight: 'none', aspectRatio: 'auto', background: bg } : { background: bg, overflow: 'hidden' }}>
      {(ownsPause || started) && <iframe ref={frameRef} src={src} title={enlargeLabel} style={frameStyle} allow="fullscreen; autoplay" onLoad={onLoad} />}
      {!running && !hold && (
        <div className="c-gate" style={ownsPause || started ? undefined : { background: tint }} onClick={play}>
          <div className="c-start">
            {!started && <p>{startLabel}</p>}
            <button type="button" className="press c-play" aria-label={startLabel} style={{ background: '#fff' }}>
              <span className="breathe"><PlayIcon color="var(--primary)" /></span>
            </button>
          </div>
        </div>
      )}
      {corner && !portal ? (!cornerFree ? null :
        /* the game left its top-left slot free: our button sits exactly there (scaled with the game), light so it stands out —
           enlarge when small, shrink in full screen (the game has no ✕ inside the course) */
        <button type="button" className="press c-practice-corner" aria-label={full?.label ?? (big ? shrinkLabel || enlargeLabel : enlargeLabel)} title={full?.label ?? (big ? shrinkLabel || enlargeLabel : enlargeLabel)}
          onClick={full ? () => { full.toggle(); frameRef.current?.focus() } : big ? shrink : enlarge} style={{ left: 10 * k, top: 10 * k, width: 44 * k, height: 44 * k }}>
          {(full ? full.on : big) ? <ShrinkIcon /> : <EnlargeIcon />}
        </button>
      ) : (
        /* במסך מלא אין כפתור משלנו: ה-✕ של ההתנסות (exit) ו-Esc מחזירים לקטן */
        !big && !portal && (
          <button type="button" className="press c-practice-btn" aria-label={enlargeLabel} title={enlargeLabel} onClick={enlarge}>
            <EnlargeIcon />
          </button>
        )
      )}
    </div>
  )
  return portal ? createPortal(<div className="course" style={{ position: 'fixed', inset: 0, zIndex: 60, minHeight: 0, ...(hold ? { visibility: 'hidden', pointerEvents: 'none' } : {}) }}>{node}</div>, document.body) : node
}

export function ShrinkIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
    </svg>
  )
}

export function EnlargeIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  )
}
