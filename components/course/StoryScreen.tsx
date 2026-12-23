'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { fill } from '@/lib/course/content'
import { canSpeak, speak } from '@/lib/course/speak'
import { CHAPTERS, STORY, storyTail } from '@/lib/course/story'
import type { Look } from '@/lib/shop/config'
import { tone } from '@/lib/shop/client'
import { useArt } from './LowPoly'
import { storyScene } from './storyScene'

const MUTE_KEY = 'kidodo-guide-muted'   // אותו מתג כמו הדיבור של הדמות

/**
 * מסך סיפור (סטטי): תמונה, המשפטים שמתגלים אחד אחרי השני, בחירה בין שתי אפשרויות, תגובה ומשפט מעבר.
 * עם הקראה המשפטים מתקדמים לבד; בלי קול — ״הבא״ או נגיעה בתמונה. אין אפשרות נכונה: שתיהן מגיעות לאותו מקום.
 */
export default function StoryScreen({ chapter, look, icons, nextLesson, onPick, onClose }: {
  chapter: number
  look: Look
  /** הסמלים של האבנים שהונחו */
  icons: string[]
  /** השיעור הבא, למשפט המעבר */
  nextLesson?: string
  onPick: (option: number) => void
  onClose: () => void
}) {
  const ui = STORY.ui, c = CHAPTERS[chapter]
  const [picked, setPicked] = useState<number | null>(null)
  // הפתיחה (וכל כניסה שבה הדפדפן עוד לא מרשה קול) מחכה ללחיצה על ״מתחילים״
  const [at, setAt] = useState(() => (chapter === 0 || !canSpeak() ? -1 : 0))
  const [muted, setMuted] = useState(() => { try { return localStorage.getItem(MUTE_KEY) === '1' } catch { return false } })
  const ask = c.lines.length   // מכאן: השאלה, אפשרות א׳, אפשרות ב׳
  const script = useMemo(() => (picked == null
    ? [...c.lines, c.ask, ...c.options.map(o => o.text)]
    : [c.options[picked].reply, ...storyTail(chapter, nextLesson)]), [c, chapter, nextLesson, picked])
  const choosing = picked == null && at >= ask
  const ended = picked != null && at === script.length - 1

  useEffect(() => {
    if (at < 0 || muted) return
    let t: ReturnType<typeof setTimeout> | undefined
    const t0 = performance.now(), text = script[at]
    const stop = speak(text, () => {
      if (at >= script.length - 1 || performance.now() - t0 < text.length * 25) return   // נגמר מיד = אין קול במכשיר: ממשיכים בנגיעה
      t = setTimeout(() => setAt(at + 1), 350)
    }, undefined, false)
    return () => { stop?.(); clearTimeout(t) }
  }, [at, script, muted])

  const next = () => { if (at < (picked == null ? ask : script.length - 1)) { tone(560, .06, 'triangle', .05); setAt(at + 1) } }
  const choose = (o: number) => {
    if (picked != null) return
    tone(660, .1, 'triangle', .06); tone(990, .14, 'triangle', .05, .07)
    setPicked(o); setAt(0); onPick(o)
  }
  const toggle = () => setMuted(m => { try { localStorage.setItem(MUTE_KEY, m ? '0' : '1') } catch { /* */ } return !m })

  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // המשפט הנוכחי והכפתורים תמיד נראים, גם כשהטקסט ארוך מהלוח
  const main = useRef<HTMLButtonElement>(null)
  const text = useRef<HTMLDivElement>(null)
  useEffect(() => { text.current?.scrollTo({ top: text.current.scrollHeight }); main.current?.focus({ preventScroll: true }) }, [at, picked])

  return (
    <div className="st-screen" role="dialog" aria-modal="true" aria-label={c.title}>
      <div className="st-pic" onClick={() => { if (at >= 0) next() }}><Picture chapter={chapter} look={look} icons={icons} /></div>
      <button type="button" className="press st-round st-close" onClick={onClose} aria-label={ui.close} title={ui.close}>
        <svg viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <button type="button" className="press st-round st-mute" onClick={toggle} aria-pressed={muted} aria-label={muted ? ui.unmute : ui.mute} title={muted ? ui.unmute : ui.mute}>
        <svg viewBox="0 0 24 24" aria-hidden><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />{muted ? <path d="M3 3l18 18" /> : <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />}</svg>
      </button>
      <div className="st-panel">
        <h2>{c.title}{chapter > 0 && chapter < CHAPTERS.length - 1 && <span>{fill(ui.chapter, { n: chapter })}</span>}</h2>
        <div ref={text} className="st-text" aria-live="polite">
          {picked != null && <p className="st-picked">{c.options[picked].text}</p>}
          {script.slice(0, picked == null ? ask + 1 : undefined).slice(0, at + 1).map((l, i) => (
            <p key={(picked ?? '') + '-' + i} data-now={i === Math.min(at, picked == null ? ask : at) || undefined} data-ask={picked == null && i === ask || undefined}>{l}</p>
          ))}
        </div>
        <div className="st-actions">
          {at < 0 ? <button ref={main} type="button" className="press st-btn" data-main onClick={() => setAt(0)}>{ui.begin}</button>
            : choosing ? c.options.map((o, i) => (
              <button key={i} type="button" className="press st-btn" data-now={at === ask + 1 + i || undefined} onClick={() => choose(i)}>{o.text}</button>
            ))
            : ended ? <button ref={main} type="button" className="press st-btn" data-main onClick={onClose}>{ui.done}</button>
            : <button ref={main} type="button" className="press st-btn" onClick={next}>{ui.next}</button>}
        </div>
      </div>
    </div>
  )
}

/** התמונה: נבנית פעם אחת לפרק, והחיתוך מתאים לצורת המסך (בטלפון מתקרבים אל הדמויות והטירה) */
function Picture({ chapter, look, icons }: { chapter: number; look: Look; icons: string[] }) {
  const LP = useArt()
  const box = useRef<HTMLDivElement>(null)
  const [ratio, setRatio] = useState(1.5)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => { const { width, height } = e.contentRect; if (width && height) setRatio(width / height) })
    if (box.current) ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  const svg = useMemo(() => (LP ? storyScene(LP, chapter, icons, look, CHAPTERS[chapter].scene) : ''), [LP, chapter, icons, look])
  const w = Math.max(620, Math.min(1200, 800 * ratio)), x = Math.max(0, Math.min(1200 - w, 738 - w / 2))
  return (
    <div ref={box}>
      <svg viewBox={`${x.toFixed(0)} 0 ${w.toFixed(0)} 800`} preserveAspectRatio="xMidYMid slice" aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  )
}
